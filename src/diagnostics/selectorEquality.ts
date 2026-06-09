import type { CounterState } from "../store";
import { shallowEqual } from "../renderCounter";

export type IdentityReport<T> = {
  sameReference: boolean;
  shallowEqual: boolean;
  first: T;
  second: T;
};

export type EqualityFn<T> = (a: T, b: T) => boolean;

export const defaultZustandEquality: EqualityFn<unknown> = Object.is;

export function compareSelectorIdentity<T>(
  selector: (state: CounterState) => T,
  state: CounterState,
): IdentityReport<T> {
  const first = selector(state);
  const second = selector(state);
  return {
    sameReference: Object.is(first, second),
    shallowEqual: shallowEqual(first, second),
    first,
    second,
  };
}

export function countTriggeredUpdates<T>(
  outputs: ReadonlyArray<T>,
  equalityFn: EqualityFn<T>,
): number {
  let triggered = 0;
  for (let i = 1; i < outputs.length; i += 1) {
    if (!equalityFn(outputs[i - 1], outputs[i])) {
      triggered += 1;
    }
  }
  return triggered;
}

export type SimulatedSubscription<T> = {
  outputs: T[];
  triggered: number;
};

export function simulateSubscription<T>(
  selector: (state: CounterState) => T,
  states: ReadonlyArray<CounterState>,
  equalityFn: EqualityFn<T>,
): SimulatedSubscription<T> {
  const outputs = states.map((state) => selector(state));
  return {
    outputs,
    triggered: countTriggeredUpdates(outputs, equalityFn),
  };
}
