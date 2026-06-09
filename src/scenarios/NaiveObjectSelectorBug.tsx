import { useCounterStore, type CounterState } from "../store";
import { useRenderSnapshot } from "../renderCounter";

export type StepMaxSlice = {
  step: number;
  max: number;
};

export type CountLabelSlice = {
  count: number;
  label: string;
};

export const naiveStepMaxSelector = (state: CounterState): StepMaxSlice => ({
  step: state.settings.step,
  max: state.settings.max,
});

export const naiveCountLabelSelector = (
  state: CounterState,
): CountLabelSlice => ({
  count: state.count,
  label: state.label,
});

export function NaiveStepMaxDisplay() {
  const slice = useCounterStore(naiveStepMaxSelector);
  const renders = useRenderSnapshot("NaiveStepMaxDisplay", slice);
  return (
    <section data-testid="naive-step-max">
      <span data-testid="naive-step-max-step">{slice.step}</span>
      <span data-testid="naive-step-max-max">{slice.max}</span>
      <span data-testid="naive-step-max-renders">{renders}</span>
    </section>
  );
}

export function NaiveCountLabelDisplay() {
  const slice = useCounterStore(naiveCountLabelSelector);
  const renders = useRenderSnapshot("NaiveCountLabelDisplay", slice);
  return (
    <section data-testid="naive-count-label">
      <span data-testid="naive-count-label-count">{slice.count}</span>
      <span data-testid="naive-count-label-label">{slice.label}</span>
      <span data-testid="naive-count-label-renders">{renders}</span>
    </section>
  );
}

export function NaiveSelectorBugHarness() {
  return (
    <div data-testid="naive-selector-bug-harness">
      <h2>Naive object-returning selectors</h2>
      <NaiveStepMaxDisplay />
      <NaiveCountLabelDisplay />
    </div>
  );
}
