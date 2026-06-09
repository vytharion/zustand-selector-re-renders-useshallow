import { describe, expect, test, beforeEach, afterEach } from "bun:test";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useCounterStore } from "../src/store";
import {
  UseShallowFixHarness,
} from "../src/scenarios/UseShallowFix";
import {
  getRenderCount,
  getWastedRenderCount,
  resetRenderCounters,
} from "../src/renderCounter";

const initialSnapshot = useCounterStore.getState();

let container: HTMLDivElement;
let root: Root;

function mount(): void {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(<UseShallowFixHarness />);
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

describe("useShallow harness — render counts collapse to legitimate updates only", () => {
  beforeEach(() => {
    mount();
  });

  afterEach(() => {
    unmount();
  });

  test("all three displays mount once with the seeded values", () => {
    expect(getRenderCount("NaiveStepMaxControl")).toBe(1);
    expect(getRenderCount("UseShallowStepMaxDisplay")).toBe(1);
    expect(getRenderCount("UseShallowCountLabelDisplay")).toBe(1);
    expect(
      container.querySelector("[data-testid='use-shallow-step-max-step']")
        ?.textContent,
    ).toBe("1");
    expect(
      container.querySelector("[data-testid='use-shallow-step-max-max']")
        ?.textContent,
    ).toBe("100");
    expect(
      container.querySelector("[data-testid='use-shallow-count-label-count']")
        ?.textContent,
    ).toBe("0");
    expect(
      container.querySelector("[data-testid='use-shallow-count-label-label']")
        ?.textContent,
    ).toBe("clicks");
  });

  test("increment leaves UseShallowStepMaxDisplay untouched while the naive control re-renders", () => {
    act(() => {
      useCounterStore.getState().increment();
    });
    expect(getRenderCount("NaiveStepMaxControl")).toBe(2);
    expect(getWastedRenderCount("NaiveStepMaxControl")).toBe(1);
    expect(getRenderCount("UseShallowStepMaxDisplay")).toBe(1);
    expect(getWastedRenderCount("UseShallowStepMaxDisplay")).toBe(0);
    expect(getRenderCount("UseShallowCountLabelDisplay")).toBe(2);
    expect(getWastedRenderCount("UseShallowCountLabelDisplay")).toBe(0);
  });

  test("setLabel does not re-render UseShallowStepMaxDisplay even though the naive control does", () => {
    act(() => {
      useCounterStore.getState().setLabel("taps");
    });
    expect(getRenderCount("NaiveStepMaxControl")).toBe(2);
    expect(getWastedRenderCount("NaiveStepMaxControl")).toBe(1);
    expect(getRenderCount("UseShallowStepMaxDisplay")).toBe(1);
    expect(getWastedRenderCount("UseShallowStepMaxDisplay")).toBe(0);
    expect(getRenderCount("UseShallowCountLabelDisplay")).toBe(2);
    expect(getWastedRenderCount("UseShallowCountLabelDisplay")).toBe(0);
  });

  test("setStep does not re-render UseShallowCountLabelDisplay because count and label stay shallow-equal", () => {
    act(() => {
      useCounterStore.getState().setStep(7);
    });
    expect(getRenderCount("UseShallowStepMaxDisplay")).toBe(2);
    expect(getWastedRenderCount("UseShallowStepMaxDisplay")).toBe(0);
    expect(getRenderCount("UseShallowCountLabelDisplay")).toBe(1);
    expect(getWastedRenderCount("UseShallowCountLabelDisplay")).toBe(0);
    expect(
      container.querySelector("[data-testid='use-shallow-step-max-step']")
        ?.textContent,
    ).toBe("7");
  });

  test("a real change to step+max still propagates through useShallow", () => {
    act(() => {
      useCounterStore.getState().setStep(5);
    });
    expect(getRenderCount("UseShallowStepMaxDisplay")).toBe(2);
    expect(
      container.querySelector("[data-testid='use-shallow-step-max-step']")
        ?.textContent,
    ).toBe("5");
    expect(
      container.querySelector("[data-testid='use-shallow-step-max-max']")
        ?.textContent,
    ).toBe("100");
  });

  test("a chain of three mutations records zero wasted renders for both useShallow subscribers", () => {
    act(() => {
      useCounterStore.getState().increment();
    });
    act(() => {
      useCounterStore.getState().setLabel("taps");
    });
    act(() => {
      useCounterStore.getState().setStep(3);
    });

    expect(getRenderCount("NaiveStepMaxControl")).toBe(4);
    expect(getWastedRenderCount("NaiveStepMaxControl")).toBe(2);

    expect(getRenderCount("UseShallowStepMaxDisplay")).toBe(2);
    expect(getWastedRenderCount("UseShallowStepMaxDisplay")).toBe(0);

    expect(getRenderCount("UseShallowCountLabelDisplay")).toBe(3);
    expect(getWastedRenderCount("UseShallowCountLabelDisplay")).toBe(0);
  });

  test("useShallow returns the cached reference when the underlying slice values do not change", () => {
    const stepMaxAtMount = container.querySelector(
      "[data-testid='use-shallow-step-max-renders']",
    )?.textContent;
    act(() => {
      useCounterStore.getState().increment();
    });
    act(() => {
      useCounterStore.getState().setLabel("taps");
    });
    const stepMaxAfter = container.querySelector(
      "[data-testid='use-shallow-step-max-renders']",
    )?.textContent;
    expect(stepMaxAtMount).toBe("1");
    expect(stepMaxAfter).toBe("1");
  });
});
