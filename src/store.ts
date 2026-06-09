import { create } from "zustand";

export type CounterSettings = {
  step: number;
  max: number;
};

export type CounterState = {
  count: number;
  label: string;
  settings: CounterSettings;
  increment: () => void;
  setLabel: (label: string) => void;
  setStep: (step: number) => void;
};

export const useCounterStore = create<CounterState>((set) => ({
  count: 0,
  label: "clicks",
  settings: { step: 1, max: 100 },
  increment: () =>
    set((state) => {
      const next = state.count + state.settings.step;
      if (next > state.settings.max) {
        return { count: state.settings.max };
      }
      return { count: next };
    }),
  setLabel: (label) => set({ label }),
  setStep: (step) =>
    set((state) => ({
      settings: { ...state.settings, step },
    })),
}));
