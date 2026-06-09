import { useCounterStore } from "../store";
import { useRenderTracker } from "../renderCounter";

export function CountDisplay() {
  const renders = useRenderTracker("CountDisplay");
  const count = useCounterStore((state) => state.count);
  return (
    <section data-testid="count-display">
      <span data-testid="count-value">{count}</span>
      <span data-testid="count-renders">{renders}</span>
    </section>
  );
}
