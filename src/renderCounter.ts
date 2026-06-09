import { useRef } from "react";

export type RenderCounters = Record<string, number>;

const counters: RenderCounters = {};

export function recordRender(name: string): number {
  const next = (counters[name] ?? 0) + 1;
  counters[name] = next;
  return next;
}

export function getRenderCount(name: string): number {
  return counters[name] ?? 0;
}

export function resetRenderCounters(): void {
  for (const key of Object.keys(counters)) {
    delete counters[key];
  }
}

export function snapshotRenderCounters(): RenderCounters {
  return { ...counters };
}

export function useRenderTracker(name: string): number {
  const renderRef = useRef(0);
  renderRef.current = recordRender(name);
  return renderRef.current;
}
