import { describe, expect, test, beforeEach, afterEach } from "bun:test";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useCounterStore } from "../src/store";
import {
  SelectorIdentityDiagnosticHarness,
  atomicMaxSelector,
  atomicStepSelector,
} from "../src/scenarios/SelectorIdentityDiagnostic";
import { naiveStepMaxSelector } from "../src/scenarios/NaiveObjectSelectorBug";
import {
  compareSelectorIdentity,
  countTriggeredUpdates,
  defaultZustandEquality,
  simulateSubscription,
} from "../src/diagnostics/selectorEquality";
import {
  getRenderCount,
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
    root.render(<SelectorIdentityDiagnosticHarness />);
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

describe("equality diagnostic helpers expose the root cause", () => {
  test("compareSelectorIdentity reports a fresh reference with shallow-equal contents", () => {
    const report = compareSelectorIdentity(
      naiveStepMaxSelector,
      useCounterStore.getState(),
    );
    expect(report.sameReference).toBe(false);
    expect(report.shallowEqual).toBe(true);
    expect(report.first).toEqual({ step: 1, max: 100 });
    expect(report.second).toEqual({ step: 1, max: 100 });
  });

  test("atomic selectors return primitives that survive Object.is across calls", () => {
    const state = useCounterStore.getState();
    expect(Object.is(atomicStepSelector(state), atomicStepSelector(state))).toBe(true);
    expect(Object.is(atomicMaxSelector(state), atomicMaxSelector(state))).toBe(true);
  });

  test("defaultZustandEquality disagrees with shallowEqual on fresh object literals", () => {
    const state = useCounterStore.getState();
    const a = naiveStepMaxSelector(state);
    const b = naiveStepMaxSelector(state);
    expect(defaultZustandEquality(a, b)).toBe(false);
    expect(shallowEqual(a, b)).toBe(true);
  });

  test("countTriggeredUpdates flags every transition under Object.is and none under shallowEqual", () => {
    const state = useCounterStore.getState();
    const outputs = [
      naiveStepMaxSelector(state),
      naiveStepMaxSelector(state),
      naiveStepMaxSelector(state),
      naiveStepMaxSelector(state),
    ];
    expect(countTriggeredUpdates(outputs, defaultZustandEquality)).toBe(3);
    expect(countTriggeredUpdates(outputs, shallowEqual)).toBe(0);
  });

  test("simulateSubscription over a three-step state timeline highlights the asymmetry", () => {
    const stateA = useCounterStore.getState();
    useCounterStore.getState().increment();
    const stateB = useCounterStore.getState();
    useCounterStore.getState().setLabel("taps");
    const stateC = useCounterStore.getState();

    const naiveDefault = simulateSubscription(
      naiveStepMaxSelector,
      [stateA, stateB, stateC],
      defaultZustandEquality,
    );
    const naiveShallow = simulateSubscription(
      naiveStepMaxSelector,
      [stateA, stateB, stateC],
      shallowEqual,
    );
    const atomicStepUnderObjectIs = simulateSubscription(
      atomicStepSelector,
      [stateA, stateB, stateC],
      defaultZustandEquality,
    );

    expect(naiveDefault.triggered).toBe(2);
    expect(naiveShallow.triggered).toBe(0);
    expect(atomicStepUnderObjectIs.triggered).toBe(0);
  });
});

describe("diagnostic harness — render counts isolate the equality regime", () => {
  beforeEach(() => {
    mount();
  });

  afterEach(() => {
    unmount();
  });

  test("all three displays mount once and show the seeded settings slice", () => {
    expect(getRenderCount("DefaultEqualityStepMax")).toBe(1);
    expect(getRenderCount("ShallowEqualityStepMax")).toBe(1);
    expect(getRenderCount("AtomicStepMax")).toBe(1);
    expect(
      container.querySelector("[data-testid='default-equality-step-max-step']")
        ?.textContent,
    ).toBe("1");
    expect(
      container.querySelector("[data-testid='shallow-equality-step-max-step']")
        ?.textContent,
    ).toBe("1");
    expect(
      container.querySelector("[data-testid='atomic-step-max-step']")?.textContent,
    ).toBe("1");
  });

  test("increment re-renders only the default-equality display", () => {
    act(() => {
      useCounterStore.getState().increment();
    });
    expect(getRenderCount("DefaultEqualityStepMax")).toBe(2);
    expect(getRenderCount("ShallowEqualityStepMax")).toBe(1);
    expect(getRenderCount("AtomicStepMax")).toBe(1);
  });

  test("setLabel re-renders only the default-equality display", () => {
    act(() => {
      useCounterStore.getState().setLabel("taps");
    });
    expect(getRenderCount("DefaultEqualityStepMax")).toBe(2);
    expect(getRenderCount("ShallowEqualityStepMax")).toBe(1);
    expect(getRenderCount("AtomicStepMax")).toBe(1);
  });

  test("setStep re-renders all three displays exactly once and updates the DOM", () => {
    act(() => {
      useCounterStore.getState().setStep(5);
    });
    expect(getRenderCount("DefaultEqualityStepMax")).toBe(2);
    expect(getRenderCount("ShallowEqualityStepMax")).toBe(2);
    expect(getRenderCount("AtomicStepMax")).toBe(2);
    expect(
      container.querySelector("[data-testid='default-equality-step-max-step']")
        ?.textContent,
    ).toBe("5");
    expect(
      container.querySelector("[data-testid='shallow-equality-step-max-step']")
        ?.textContent,
    ).toBe("5");
    expect(
      container.querySelector("[data-testid='atomic-step-max-step']")?.textContent,
    ).toBe("5");
  });

  test("a chain of three mutations isolates the default-equality display as the over-renderer", () => {
    act(() => {
      useCounterStore.getState().increment();
    });
    act(() => {
      useCounterStore.getState().setLabel("taps");
    });
    act(() => {
      useCounterStore.getState().setStep(7);
    });

    expect(getRenderCount("DefaultEqualityStepMax")).toBe(4);
    expect(getRenderCount("ShallowEqualityStepMax")).toBe(2);
    expect(getRenderCount("AtomicStepMax")).toBe(2);
  });
});
