import { useShallow } from "zustand/react/shallow";
import { useStoreWithEqualityFn } from "zustand/traditional";
import { useCounterStore, type CounterState } from "../store";
import { useRenderSnapshot, shallowEqual } from "../renderCounter";
import {
  naiveStepMaxSelector,
  type StepMaxSlice,
} from "./NaiveObjectSelectorBug";

export const atomicStepSelector = (state: CounterState): number =>
  state.settings.step;

export const atomicMaxSelector = (state: CounterState): number =>
  state.settings.max;

export function stepMaxEquality(a: StepMaxSlice, b: StepMaxSlice): boolean {
  return a.step === b.step && a.max === b.max;
}

export function ComparisonAtomic() {
  const step = useCounterStore(atomicStepSelector);
  const max = useCounterStore(atomicMaxSelector);
  const slice: StepMaxSlice = { step, max };
  const renders = useRenderSnapshot("ComparisonAtomic", slice);
  return (
    <section data-testid="comparison-atomic">
      <span data-testid="comparison-atomic-step">{step}</span>
      <span data-testid="comparison-atomic-max">{max}</span>
      <span data-testid="comparison-atomic-renders">{renders}</span>
    </section>
  );
}

export function ComparisonUseShallow() {
  const slice = useCounterStore(useShallow(naiveStepMaxSelector));
  const renders = useRenderSnapshot("ComparisonUseShallow", slice);
  return (
    <section data-testid="comparison-use-shallow">
      <span data-testid="comparison-use-shallow-step">{slice.step}</span>
      <span data-testid="comparison-use-shallow-max">{slice.max}</span>
      <span data-testid="comparison-use-shallow-renders">{renders}</span>
    </section>
  );
}

export function ComparisonCustomEquality() {
  const slice = useStoreWithEqualityFn(
    useCounterStore,
    naiveStepMaxSelector,
    (a, b) => shallowEqual(a, b) && stepMaxEquality(a, b),
  );
  const renders = useRenderSnapshot("ComparisonCustomEquality", slice);
  return (
    <section data-testid="comparison-custom-equality">
      <span data-testid="comparison-custom-equality-step">{slice.step}</span>
      <span data-testid="comparison-custom-equality-max">{slice.max}</span>
      <span data-testid="comparison-custom-equality-renders">{renders}</span>
    </section>
  );
}

export function SelectorStrategyComparisonHarness() {
  return (
    <div data-testid="selector-strategy-comparison-harness">
      <h2>Atomic vs useShallow vs custom equality</h2>
      <ComparisonAtomic />
      <ComparisonUseShallow />
      <ComparisonCustomEquality />
    </div>
  );
}
