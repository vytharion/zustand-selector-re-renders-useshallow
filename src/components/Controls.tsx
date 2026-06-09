import { useCounterStore } from "../store";
import { useRenderTracker } from "../renderCounter";

export function Controls() {
  const renders = useRenderTracker("Controls");
  const increment = useCounterStore((state) => state.increment);
  const setLabel = useCounterStore((state) => state.setLabel);
  const setStep = useCounterStore((state) => state.setStep);
  return (
    <section data-testid="controls">
      <button data-testid="increment-button" onClick={increment}>
        +1
      </button>
      <button
        data-testid="rename-button"
        onClick={() => setLabel("taps")}
      >
        Rename to taps
      </button>
      <button
        data-testid="step-button"
        onClick={() => setStep(5)}
      >
        Step = 5
      </button>
      <span data-testid="controls-renders">{renders}</span>
    </section>
  );
}
