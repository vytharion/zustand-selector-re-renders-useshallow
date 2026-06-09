import { useCounterStore } from "../store";
import { useRenderSnapshot } from "../renderCounter";

export function SettingsPanel() {
  const slice = useCounterStore((state) => ({
    step: state.settings.step,
    max: state.settings.max,
  }));
  const renders = useRenderSnapshot("SettingsPanel", slice);
  return (
    <section data-testid="settings-panel">
      <span data-testid="settings-step">{slice.step}</span>
      <span data-testid="settings-max">{slice.max}</span>
      <span data-testid="settings-renders">{renders}</span>
    </section>
  );
}
