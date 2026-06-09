import { useCounterStore } from "./store";

export function App() {
  const count = useCounterStore((state) => state.count);
  const label = useCounterStore((state) => state.label);
  const increment = useCounterStore((state) => state.increment);

  return (
    <main style={{ fontFamily: "system-ui", padding: "2rem" }}>
      <h1>Zustand re-render lab</h1>
      <p>
        {count} {label}
      </p>
      <button onClick={increment}>+1</button>
    </main>
  );
}
