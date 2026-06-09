import { useRef } from "react";

export type RenderCounters = Record<string, number>;

type RenderRecord = {
  total: number;
  wasted: number;
  lastValue: unknown;
  hasLastValue: boolean;
};

const records: Record<string, RenderRecord> = {};

function ensureRecord(name: string): RenderRecord {
  const existing = records[name];
  if (existing !== undefined) {
    return existing;
  }
  const created: RenderRecord = {
    total: 0,
    wasted: 0,
    lastValue: undefined,
    hasLastValue: false,
  };
  records[name] = created;
  return created;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object") {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function shallowEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) {
    return true;
  }
  if (!isPlainObject(a) || !isPlainObject(b)) {
    return false;
  }
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) {
    return false;
  }
  for (const key of aKeys) {
    if (!Object.prototype.hasOwnProperty.call(b, key)) {
      return false;
    }
    if (!Object.is(a[key], b[key])) {
      return false;
    }
  }
  return true;
}

export function recordRender(name: string): number {
  const record = ensureRecord(name);
  record.total += 1;
  return record.total;
}

export function recordRenderWithValue(name: string, value: unknown): number {
  const record = ensureRecord(name);
  record.total += 1;
  if (record.hasLastValue) {
    const sameReference = Object.is(record.lastValue, value);
    if (!sameReference && shallowEqual(record.lastValue, value)) {
      record.wasted += 1;
    }
  }
  record.lastValue = value;
  record.hasLastValue = true;
  return record.total;
}

export function getRenderCount(name: string): number {
  return records[name]?.total ?? 0;
}

export function getWastedRenderCount(name: string): number {
  return records[name]?.wasted ?? 0;
}

export function resetRenderCounters(): void {
  for (const key of Object.keys(records)) {
    delete records[key];
  }
}

export function snapshotRenderCounters(): RenderCounters {
  const snapshot: RenderCounters = {};
  for (const [key, record] of Object.entries(records)) {
    snapshot[key] = record.total;
  }
  return snapshot;
}

export type RenderReport = Array<{
  name: string;
  total: number;
  wasted: number;
}>;

export function reportRenders(): RenderReport {
  return Object.entries(records).map(([name, record]) => ({
    name,
    total: record.total,
    wasted: record.wasted,
  }));
}

export function useRenderTracker(name: string): number {
  const renderRef = useRef(0);
  renderRef.current = recordRender(name);
  return renderRef.current;
}

export function useRenderSnapshot<T>(name: string, value: T): number {
  const renderRef = useRef(0);
  renderRef.current = recordRenderWithValue(name, value);
  return renderRef.current;
}
