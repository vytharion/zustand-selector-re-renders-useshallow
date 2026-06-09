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

export function DefaultEqualityStepMax() {
  const slice = useCounterStore(naiveStepMaxSelector);
  const renders = useRenderSnapshot("DefaultEqualityStepMax", slice);
  return (
    <section data-testid="default-equality-step-max">
      <span data-testid="default-equality-step-max-step">{slice.step}</span>
      <span data-testid="default-equality-step-max-max">{slice.max}</span>
      <span data-testid="default-equality-step-max-renders">{renders}</span>
    </section>
  );
}

export function ShallowEqualityStepMax() {
  const slice = useStoreWithEqualityFn(
    useCounterStore,
    naiveStepMaxSelector,
    shallowEqual,
  );
  const renders = useRenderSnapshot("ShallowEqualityStepMax", slice);
  return (
    <section data-testid="shallow-equality-step-max">
      <span data-testid="shallow-equality-step-max-step">{slice.step}</span>
      <span data-testid="shallow-equality-step-max-max">{slice.max}</span>
      <span data-testid="shallow-equality-step-max-renders">{renders}</span>
    </section>
  );
}

export function AtomicStepMax() {
  const step = useCounterStore(atomicStepSelector);
  const max = useCounterStore(atomicMaxSelector);
  const slice: StepMaxSlice = { step, max };
  const renders = useRenderSnapshot("AtomicStepMax", slice);
  return (
    <section data-testid="atomic-step-max">
      <span data-testid="atomic-step-max-step">{step}</span>
      <span data-testid="atomic-step-max-max">{max}</span>
      <span data-testid="atomic-step-max-renders">{renders}</span>
    </section>
  );
}

export function SelectorIdentityDiagnosticHarness() {
  return (
    <div data-testid="selector-identity-diagnostic-harness">
      <h2>Selector identity diagnostic</h2>
      <DefaultEqualityStepMax />
      <ShallowEqualityStepMax />
      <AtomicStepMax />
    </div>
  );
}
