import { CountDisplay } from "./components/CountDisplay";
import { LabelDisplay } from "./components/LabelDisplay";
import { SettingsPanel } from "./components/SettingsPanel";
import { Controls } from "./components/Controls";

export function App() {
  return (
    <main style={{ fontFamily: "system-ui", padding: "2rem" }}>
      <h1>Zustand re-render lab</h1>
      <CountDisplay />
      <LabelDisplay />
      <SettingsPanel />
      <Controls />
    </main>
  );
}
