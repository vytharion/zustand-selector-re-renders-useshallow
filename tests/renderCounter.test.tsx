import { describe, expect, test, beforeEach, afterEach } from "bun:test";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { App } from "../src/App";
import { useCounterStore } from "../src/store";
import {
  getRenderCount,
  getWastedRenderCount,
  recordRenderWithValue,
  reportRenders,
  resetRenderCounters,
  shallowEqual,
  snapshotRenderCounters,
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
});

describe("shallowEqual", () => {
  test("treats identical primitives as equal", () => {
    expect(shallowEqual(1, 1)).toBe(true);
    expect(shallowEqual("a", "a")).toBe(true);
    expect(shallowEqual(null, null)).toBe(true);
  });

  test("treats different primitives as unequal", () => {
    expect(shallowEqual(1, 2)).toBe(false);
    expect(shallowEqual("a", "b")).toBe(false);
    expect(shallowEqual(null, undefined)).toBe(false);
  });

  test("treats structurally identical objects as equal across references", () => {
    expect(shallowEqual({ step: 1, max: 100 }, { step: 1, max: 100 })).toBe(true);
  });

  test("detects differing keys or values", () => {
    expect(shallowEqual({ step: 1 }, { step: 1, max: 100 })).toBe(false);
    expect(shallowEqual({ step: 1, max: 100 }, { step: 2, max: 100 })).toBe(false);
  });
});

describe("recordRenderWithValue", () => {
  test("counts the first render as never wasted", () => {
    recordRenderWithValue("widget", { step: 1, max: 100 });
    expect(getRenderCount("widget")).toBe(1);
    expect(getWastedRenderCount("widget")).toBe(0);
  });

  test("flags a fresh object with identical shape as a wasted render", () => {
    recordRenderWithValue("widget", { step: 1, max: 100 });
    recordRenderWithValue("widget", { step: 1, max: 100 });
    expect(getRenderCount("widget")).toBe(2);
    expect(getWastedRenderCount("widget")).toBe(1);
  });

  test("does not count a render with a genuine value change as wasted", () => {
    recordRenderWithValue("widget", { step: 1, max: 100 });
    recordRenderWithValue("widget", { step: 5, max: 100 });
    expect(getRenderCount("widget")).toBe(2);
    expect(getWastedRenderCount("widget")).toBe(0);
  });

  test("does not count a render reusing the same reference as wasted", () => {
    const shared = { step: 1, max: 100 };
    recordRenderWithValue("widget", shared);
    recordRenderWithValue("widget", shared);
    expect(getRenderCount("widget")).toBe(2);
    expect(getWastedRenderCount("widget")).toBe(0);
  });
});

describe("reset + snapshot + report", () => {
  test("snapshotRenderCounters reflects only total counts", () => {
    recordRenderWithValue("a", 1);
    recordRenderWithValue("a", 2);
    recordRenderWithValue("b", { x: 1 });
    expect(snapshotRenderCounters()).toEqual({ a: 2, b: 1 });
  });

  test("reportRenders surfaces total + wasted per component", () => {
    recordRenderWithValue("a", { v: 1 });
    recordRenderWithValue("a", { v: 1 });
    recordRenderWithValue("a", { v: 2 });
    const report = reportRenders();
    const entry = report.find((row) => row.name === "a");
    expect(entry).toEqual({ name: "a", total: 3, wasted: 1 });
  });

  test("resetRenderCounters clears total + wasted state", () => {
    recordRenderWithValue("a", { v: 1 });
    recordRenderWithValue("a", { v: 1 });
    resetRenderCounters();
    expect(getRenderCount("a")).toBe(0);
    expect(getWastedRenderCount("a")).toBe(0);
  });
});

describe("App-mounted instrumentation", () => {
  beforeEach(() => {
    mount();
  });

  afterEach(() => {
    unmount();
  });

  test("SettingsPanel exposes wasted renders after unrelated mutations", () => {
    const wastedBefore = getWastedRenderCount("SettingsPanel");
    expect(wastedBefore).toBe(0);

    act(() => {
      useCounterStore.getState().increment();
    });
    act(() => {
      useCounterStore.getState().setLabel("taps");
    });

    const wastedAfter = getWastedRenderCount("SettingsPanel");
    const totalAfter = getRenderCount("SettingsPanel");
    expect(totalAfter).toBe(3);
    expect(wastedAfter).toBe(2);
  });

  test("SettingsPanel still records a non-wasted render when its slice actually changes", () => {
    act(() => {
      useCounterStore.getState().setStep(5);
    });
    expect(getWastedRenderCount("SettingsPanel")).toBe(0);
    expect(getRenderCount("SettingsPanel")).toBe(2);
  });
});
