import { useCounterStore } from "../store";
import { useRenderTracker } from "../renderCounter";

export function LabelDisplay() {
  const renders = useRenderTracker("LabelDisplay");
  const label = useCounterStore((state) => state.label);
  return (
    <section data-testid="label-display">
      <span data-testid="label-value">{label}</span>
      <span data-testid="label-renders">{renders}</span>
    </section>
  );
}
