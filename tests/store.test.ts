import { describe, expect, test, beforeEach } from "bun:test";
import { useCounterStore } from "../src/store";

const initialSnapshot = useCounterStore.getState();

beforeEach(() => {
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
});

describe("counter store", () => {
  test("seeds with the expected default slices", () => {
    const state = useCounterStore.getState();
    expect(state.count).toBe(0);
    expect(state.label).toBe("clicks");
    expect(state.settings).toEqual({ step: 1, max: 100 });
  });

  test("increment advances count by the current step", () => {
    useCounterStore.getState().increment();
    expect(useCounterStore.getState().count).toBe(1);

    useCounterStore.getState().setStep(5);
    useCounterStore.getState().increment();
    expect(useCounterStore.getState().count).toBe(6);
  });

  test("increment clamps at the configured max", () => {
    useCounterStore.setState({ count: 99 });
    useCounterStore.getState().setStep(10);
    useCounterStore.getState().increment();
    expect(useCounterStore.getState().count).toBe(100);
  });

  test("setLabel updates only the label slice", () => {
    const before = useCounterStore.getState().settings;
    useCounterStore.getState().setLabel("taps");
    const after = useCounterStore.getState();
    expect(after.label).toBe("taps");
    expect(after.settings).toBe(before);
  });

  test("setStep produces a new settings object reference", () => {
    const before = useCounterStore.getState().settings;
    useCounterStore.getState().setStep(2);
    const after = useCounterStore.getState().settings;
    expect(after).not.toBe(before);
    expect(after.step).toBe(2);
    expect(after.max).toBe(100);
  });
});
