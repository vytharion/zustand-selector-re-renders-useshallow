import { useCounterStore } from "../store";
import { useRenderTracker } from "../renderCounter";

export function SettingsPanel() {
  const renders = useRenderTracker("SettingsPanel");
  const { step, max } = useCounterStore((state) => ({
    step: state.settings.step,
    max: state.settings.max,
  }));
  return (
    <section data-testid="settings-panel">
      <span data-testid="settings-step">{step}</span>
      <span data-testid="settings-max">{max}</span>
      <span data-testid="settings-renders">{renders}</span>
    </section>
  );
}
