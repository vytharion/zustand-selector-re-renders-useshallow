import { describe, expect, test, beforeEach, afterEach } from "bun:test";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useCounterStore } from "../src/store";
import {
  NaiveSelectorBugHarness,
  naiveCountLabelSelector,
  naiveStepMaxSelector,
} from "../src/scenarios/NaiveObjectSelectorBug";
import {
  getRenderCount,
  getWastedRenderCount,
  resetRenderCounters,
  shallowEqual,
} from "../src/renderCounter";

const initialSnapshot = useCounterStore.getState();

let container: HTMLDivElement;
let root: Root;

function mount(): void {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(<NaiveSelectorBugHarness />);
  });
}

function unmount(): void {
  act(() => {
    root.unmount();
  });
  container.remove();
}

function resetStore(): void {
  useCounterStore.setState(
    {
      count: 0,
      label: "clicks",
      settings: { step: 1, max: 100 },
      increment: initialSnapshot.increment,
      setLabel: initialSnapshot.setLabel,
      setStep: initialSnapshot.setStep,
    },
    true,
  );
}

beforeEach(() => {
  resetStore();
  resetRenderCounters();
});

describe("naive object-returning selectors return fresh references", () => {
  test("naiveStepMaxSelector returns a structurally identical but distinct object on each call", () => {
    const first = naiveStepMaxSelector(useCounterStore.getState());
    const second = naiveStepMaxSelector(useCounterStore.getState());
    expect(first).not.toBe(second);
    expect(shallowEqual(first, second)).toBe(true);
  });

  test("naiveCountLabelSelector returns a structurally identical but distinct object on each call", () => {
    const first = naiveCountLabelSelector(useCounterStore.getState());
    const second = naiveCountLabelSelector(useCounterStore.getState());
    expect(first).not.toBe(second);
    expect(shallowEqual(first, second)).toBe(true);
  });

  test("naiveStepMaxSelector still surfaces the underlying value when settings change", () => {
    const before = naiveStepMaxSelector(useCounterStore.getState());
    useCounterStore.getState().setStep(5);
    const after = naiveStepMaxSelector(useCounterStore.getState());
    expect(before.step).toBe(1);
    expect(after.step).toBe(5);
    expect(shallowEqual(before, after)).toBe(false);
  });
});

describe("naive selector bug — mounted harness", () => {
  beforeEach(() => {
    mount();
  });

  afterEach(() => {
    unmount();
  });

  test("both victim components mount once and read the seeded slice", () => {
    expect(getRenderCount("NaiveStepMaxDisplay")).toBe(1);
    expect(getRenderCount("NaiveCountLabelDisplay")).toBe(1);
    expect(
      container.querySelector("[data-testid='naive-step-max-step']")?.textContent,
    ).toBe("1");
    expect(
      container.querySelector("[data-testid='naive-step-max-max']")?.textContent,
    ).toBe("100");
    expect(
      container.querySelector("[data-testid='naive-count-label-count']")
        ?.textContent,
    ).toBe("0");
    expect(
      container.querySelector("[data-testid='naive-count-label-label']")
        ?.textContent,
    ).toBe("clicks");
  });

  test("incrementing count re-renders NaiveStepMaxDisplay even though step+max did not change", () => {
    act(() => {
      useCounterStore.getState().increment();
    });
    expect(getRenderCount("NaiveStepMaxDisplay")).toBe(2);
    expect(getWastedRenderCount("NaiveStepMaxDisplay")).toBe(1);
    expect(
      container.querySelector("[data-testid='naive-step-max-step']")?.textContent,
    ).toBe("1");
    expect(
      container.querySelector("[data-testid='naive-step-max-max']")?.textContent,
    ).toBe("100");
  });

  test("setLabel re-renders NaiveStepMaxDisplay even though step+max did not change", () => {
    act(() => {
      useCounterStore.getState().setLabel("taps");
    });
    expect(getRenderCount("NaiveStepMaxDisplay")).toBe(2);
    expect(getWastedRenderCount("NaiveStepMaxDisplay")).toBe(1);
  });

  test("setStep re-renders NaiveCountLabelDisplay even though count+label did not change", () => {
    act(() => {
      useCounterStore.getState().setStep(7);
    });
    expect(getRenderCount("NaiveCountLabelDisplay")).toBe(2);
    expect(getWastedRenderCount("NaiveCountLabelDisplay")).toBe(1);
    expect(
      container.querySelector("[data-testid='naive-count-label-count']")
        ?.textContent,
    ).toBe("0");
    expect(
      container.querySelector("[data-testid='naive-count-label-label']")
        ?.textContent,
    ).toBe("clicks");
  });

  test("every unrelated mutation in a chain produces one wasted render per victim", () => {
    act(() => {
      useCounterStore.getState().increment();
    });
    act(() => {
      useCounterStore.getState().setLabel("taps");
    });
    act(() => {
      useCounterStore.getState().setStep(3);
    });

    const stepMaxTotal = getRenderCount("NaiveStepMaxDisplay");
    const stepMaxWasted = getWastedRenderCount("NaiveStepMaxDisplay");
    const countLabelTotal = getRenderCount("NaiveCountLabelDisplay");
    const countLabelWasted = getWastedRenderCount("NaiveCountLabelDisplay");

    expect(stepMaxTotal).toBe(4);
    expect(stepMaxWasted).toBe(2);
    expect(countLabelTotal).toBe(4);
    expect(countLabelWasted).toBe(1);
  });

  test("a legitimate change still records a non-wasted render alongside the wasted one", () => {
    act(() => {
      useCounterStore.getState().setStep(5);
    });
    act(() => {
      useCounterStore.getState().increment();
    });

    expect(getRenderCount("NaiveStepMaxDisplay")).toBe(3);
    expect(getWastedRenderCount("NaiveStepMaxDisplay")).toBe(1);
    expect(
      container.querySelector("[data-testid='naive-step-max-step']")?.textContent,
    ).toBe("5");
  });
});
