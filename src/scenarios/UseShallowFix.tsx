import { useShallow } from "zustand/react/shallow";
import { useCounterStore } from "../store";
import { useRenderSnapshot } from "../renderCounter";
import {
  naiveCountLabelSelector,
  naiveStepMaxSelector,
} from "./NaiveObjectSelectorBug";

export function UseShallowStepMaxDisplay() {
  const slice = useCounterStore(useShallow(naiveStepMaxSelector));
  const renders = useRenderSnapshot("UseShallowStepMaxDisplay", slice);
  return (
    <section data-testid="use-shallow-step-max">
      <span data-testid="use-shallow-step-max-step">{slice.step}</span>
      <span data-testid="use-shallow-step-max-max">{slice.max}</span>
      <span data-testid="use-shallow-step-max-renders">{renders}</span>
    </section>
  );
}

export function UseShallowCountLabelDisplay() {
  const slice = useCounterStore(useShallow(naiveCountLabelSelector));
  const renders = useRenderSnapshot("UseShallowCountLabelDisplay", slice);
  return (
    <section data-testid="use-shallow-count-label">
      <span data-testid="use-shallow-count-label-count">{slice.count}</span>
      <span data-testid="use-shallow-count-label-label">{slice.label}</span>
      <span data-testid="use-shallow-count-label-renders">{renders}</span>
    </section>
  );
}

export function NaiveStepMaxControl() {
  const slice = useCounterStore(naiveStepMaxSelector);
  const renders = useRenderSnapshot("NaiveStepMaxControl", slice);
  return (
    <section data-testid="naive-step-max-control">
      <span data-testid="naive-step-max-control-step">{slice.step}</span>
      <span data-testid="naive-step-max-control-max">{slice.max}</span>
      <span data-testid="naive-step-max-control-renders">{renders}</span>
    </section>
  );
}

export function UseShallowFixHarness() {
  return (
    <div data-testid="use-shallow-fix-harness">
      <h2>useShallow fix</h2>
      <NaiveStepMaxControl />
      <UseShallowStepMaxDisplay />
      <UseShallowCountLabelDisplay />
    </div>
  );
}
