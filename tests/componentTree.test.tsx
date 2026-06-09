import { describe, expect, test, beforeEach, afterEach } from "bun:test";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { App } from "../src/App";
import { useCounterStore } from "../src/store";
import {
  getRenderCount,
  resetRenderCounters,
} from "../src/renderCounter";

const initialSnapshot = useCounterStore.getState();

let container: HTMLDivElement;
let root: Root;

function mount(): void {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(<App />);
  });
}

function unmount(): void {
  act(() => {
    root.unmount();
  });
  container.remove();
}

beforeEach(() => {
  useCounterStore.setState(
    {
      count: 0,
      label: "clicks",
      settings: { step: 1, max: 100 },
      increment: initialSnapshot.increment,
      setLabel: initialSnapshot.setLabel,
      setStep: initialSnapshot.setStep,
    },
    true,
  );
  resetRenderCounters();
  mount();
});

afterEach(() => {
  unmount();
});

describe("component tree", () => {
  test("mounts each slice subscriber with the seeded values", () => {
    expect(container.querySelector("[data-testid='count-value']")?.textContent).toBe("0");
    expect(container.querySelector("[data-testid='label-value']")?.textContent).toBe("clicks");
    expect(container.querySelector("[data-testid='settings-step']")?.textContent).toBe("1");
    expect(container.querySelector("[data-testid='settings-max']")?.textContent).toBe("100");
  });

  test("every subscriber renders exactly once on initial mount", () => {
    expect(getRenderCount("CountDisplay")).toBe(1);
    expect(getRenderCount("LabelDisplay")).toBe(1);
    expect(getRenderCount("SettingsPanel")).toBe(1);
    expect(getRenderCount("Controls")).toBe(1);
  });

  test("incrementing count re-renders only the count subscriber", () => {
    act(() => {
      useCounterStore.getState().increment();
    });
    expect(container.querySelector("[data-testid='count-value']")?.textContent).toBe("1");
    expect(getRenderCount("CountDisplay")).toBe(2);
    expect(getRenderCount("LabelDisplay")).toBe(1);
    expect(getRenderCount("Controls")).toBe(1);
  });

  test("setLabel re-renders only the label subscriber", () => {
    act(() => {
      useCounterStore.getState().setLabel("taps");
    });
    expect(container.querySelector("[data-testid='label-value']")?.textContent).toBe("taps");
    expect(getRenderCount("LabelDisplay")).toBe(2);
    expect(getRenderCount("CountDisplay")).toBe(1);
    expect(getRenderCount("Controls")).toBe(1);
  });

  test("naive object selector re-renders SettingsPanel on every unrelated mutation", () => {
    const baselineRenders = getRenderCount("SettingsPanel");

    act(() => {
      useCounterStore.getState().increment();
    });
    act(() => {
      useCounterStore.getState().setLabel("taps");
    });

    const after = getRenderCount("SettingsPanel");
    expect(after).toBeGreaterThan(baselineRenders + 1);
    expect(after).toBe(baselineRenders + 2);
  });

  test("setStep advances the visible step value through the naive selector", () => {
    act(() => {
      useCounterStore.getState().setStep(5);
    });
    expect(container.querySelector("[data-testid='settings-step']")?.textContent).toBe("5");
    expect(container.querySelector("[data-testid='settings-max']")?.textContent).toBe("100");
  });
});
