import { describe, expect, test, beforeEach, afterEach } from "bun:test";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useCounterStore } from "../src/store";
import { SelectorStrategyComparisonHarness } from "../src/scenarios/SelectorStrategyComparison";
import {
  getRenderCount,
  getWastedRenderCount,
  reportRenders,
  resetRenderCounters,
} from "../src/renderCounter";
import {
  buildStrategyTable,
  formatStrategyTable,
} from "../src/diagnostics/strategyRecommendation";

const initialSnapshot = useCounterStore.getState();

let container: HTMLDivElement;
let root: Root;

function mount(): void {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(<SelectorStrategyComparisonHarness />);
  });
}

function unmount(): void {
  act(() => {
    root.unmount();
  });
  container.remove();
}

function resetStore(): void {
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
}

beforeEach(() => {
  resetStore();
  resetRenderCounters();
});

describe("selector strategy comparison — atomic vs useShallow vs custom equality", () => {
  beforeEach(() => {
    mount();
  });

  afterEach(() => {
    unmount();
  });

  test("all three subscribers mount exactly once with the seeded values", () => {
    expect(getRenderCount("ComparisonAtomic")).toBe(1);
    expect(getRenderCount("ComparisonUseShallow")).toBe(1);
    expect(getRenderCount("ComparisonCustomEquality")).toBe(1);
    expect(
      container.querySelector("[data-testid='comparison-atomic-step']")
        ?.textContent,
    ).toBe("1");
    expect(
      container.querySelector("[data-testid='comparison-use-shallow-max']")
        ?.textContent,
    ).toBe("100");
    expect(
      container.querySelector("[data-testid='comparison-custom-equality-step']")
        ?.textContent,
    ).toBe("1");
  });

  test("an unrelated increment leaves every strategy at exactly one render", () => {
    act(() => {
      useCounterStore.getState().increment();
    });
    expect(getRenderCount("ComparisonAtomic")).toBe(1);
    expect(getWastedRenderCount("ComparisonAtomic")).toBe(0);
    expect(getRenderCount("ComparisonUseShallow")).toBe(1);
    expect(getWastedRenderCount("ComparisonUseShallow")).toBe(0);
    expect(getRenderCount("ComparisonCustomEquality")).toBe(1);
    expect(getWastedRenderCount("ComparisonCustomEquality")).toBe(0);
  });

  test("a real step change propagates through every strategy", () => {
    act(() => {
      useCounterStore.getState().setStep(7);
    });
    expect(getRenderCount("ComparisonAtomic")).toBe(2);
    expect(getRenderCount("ComparisonUseShallow")).toBe(2);
    expect(getRenderCount("ComparisonCustomEquality")).toBe(2);
    expect(
      container.querySelector("[data-testid='comparison-atomic-step']")
        ?.textContent,
    ).toBe("7");
    expect(
      container.querySelector("[data-testid='comparison-use-shallow-step']")
        ?.textContent,
    ).toBe("7");
    expect(
      container.querySelector("[data-testid='comparison-custom-equality-step']")
        ?.textContent,
    ).toBe("7");
  });

  test("under a mixed mutation chain, none of the three strategies records a wasted render", () => {
    act(() => {
      useCounterStore.getState().increment();
    });
    act(() => {
      useCounterStore.getState().setLabel("taps");
    });
    act(() => {
      useCounterStore.getState().setStep(3);
    });

    expect(getWastedRenderCount("ComparisonAtomic")).toBe(0);
    expect(getWastedRenderCount("ComparisonUseShallow")).toBe(0);
    expect(getWastedRenderCount("ComparisonCustomEquality")).toBe(0);

    expect(getRenderCount("ComparisonAtomic")).toBe(2);
    expect(getRenderCount("ComparisonUseShallow")).toBe(2);
    expect(getRenderCount("ComparisonCustomEquality")).toBe(2);
  });

  test("buildStrategyTable returns one row per strategy and recommends atomic by default", () => {
    act(() => {
      useCounterStore.getState().increment();
    });
    act(() => {
      useCounterStore.getState().setLabel("taps");
    });
    act(() => {
      useCounterStore.getState().setStep(3);
    });

    const table = buildStrategyTable(reportRenders());
    expect(table.rows).toHaveLength(3);
    expect(table.rows.map((row) => row.strategy)).toEqual([
      "atomic",
      "useShallow",
      "customEquality",
    ]);
    for (const row of table.rows) {
      expect(row.wasted).toBe(0);
      expect(row.total).toBe(2);
    }
    expect(table.recommendation).toBe("atomic");
    expect(table.rationale).toContain("atomic primitive selectors");
  });

  test("formatStrategyTable produces a readable side-by-side report including the recommendation", () => {
    act(() => {
      useCounterStore.getState().setStep(9);
    });
    const formatted = formatStrategyTable(buildStrategyTable(reportRenders()));
    expect(formatted).toContain("strategy");
    expect(formatted).toContain("atomic");
    expect(formatted).toContain("useShallow");
    expect(formatted).toContain("customEquality");
    expect(formatted).toContain("recommendation: atomic");
  });
});

describe("buildStrategyTable recommendation — picks the cheapest correct strategy", () => {
  test("falls back to atomic when the report has no comparison rows", () => {
    const table = buildStrategyTable([]);
    expect(table.recommendation).toBe("atomic");
    expect(table.rows).toHaveLength(0);
  });

  test("recommends useShallow when atomic is absent but useShallow has zero wasted renders", () => {
    const table = buildStrategyTable([
      { name: "ComparisonUseShallow", total: 3, wasted: 0 },
      { name: "ComparisonCustomEquality", total: 3, wasted: 1 },
    ]);
    expect(table.recommendation).toBe("useShallow");
  });

  test("recommends the strategy with the fewest wasted renders even if totals differ", () => {
    const table = buildStrategyTable([
      { name: "ComparisonAtomic", total: 4, wasted: 2 },
      { name: "ComparisonUseShallow", total: 3, wasted: 0 },
      { name: "ComparisonCustomEquality", total: 3, wasted: 0 },
    ]);
    expect(table.recommendation).toBe("useShallow");
  });
});
