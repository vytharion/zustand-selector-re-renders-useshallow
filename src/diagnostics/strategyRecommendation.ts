import type { RenderReport } from "../renderCounter";

export type SelectorStrategy = "atomic" | "useShallow" | "customEquality";

export type StrategyRow = {
  strategy: SelectorStrategy;
  componentName: string;
  total: number;
  wasted: number;
};

export type StrategyTable = {
  rows: StrategyRow[];
  recommendation: SelectorStrategy;
  rationale: string;
};

const STRATEGY_BY_COMPONENT: Record<string, SelectorStrategy> = {
  ComparisonAtomic: "atomic",
  ComparisonUseShallow: "useShallow",
  ComparisonCustomEquality: "customEquality",
};

const TIE_BREAKER_ORDER: SelectorStrategy[] = [
  "atomic",
  "useShallow",
  "customEquality",
];

const RATIONALE: Record<SelectorStrategy, string> = {
  atomic:
    "atomic primitive selectors win when the consuming component only needs scalar fields — no allocation, no equality check, no library glue",
  useShallow:
    "useShallow wins when the component genuinely needs a derived object/array shape and the cost of an extra shallow compare is worth dropping the wasted renders",
  customEquality:
    "custom equality only wins when shallow is wrong — nested objects, sets, maps, or domain-specific notions of sameness that shallowEqual cannot express",
};

export function buildStrategyTable(report: RenderReport): StrategyTable {
  const rows = collectRows(report);
  const recommendation = pickRecommendation(rows);
  return {
    rows,
    recommendation,
    rationale: RATIONALE[recommendation],
  };
}

function collectRows(report: RenderReport): StrategyRow[] {
  const rows: StrategyRow[] = [];
  for (const entry of report) {
    const strategy = STRATEGY_BY_COMPONENT[entry.name];
    if (strategy === undefined) {
      continue;
    }
    rows.push({
      strategy,
      componentName: entry.name,
      total: entry.total,
      wasted: entry.wasted,
    });
  }
  return rows.sort(
    (a, b) =>
      TIE_BREAKER_ORDER.indexOf(a.strategy) -
      TIE_BREAKER_ORDER.indexOf(b.strategy),
  );
}

function pickRecommendation(rows: StrategyRow[]): SelectorStrategy {
  if (rows.length === 0) {
    return "atomic";
  }
  const sorted = [...rows].sort(compareRows);
  return sorted[0].strategy;
}

function compareRows(a: StrategyRow, b: StrategyRow): number {
  if (a.wasted !== b.wasted) {
    return a.wasted - b.wasted;
  }
  if (a.total !== b.total) {
    return a.total - b.total;
  }
  return (
    TIE_BREAKER_ORDER.indexOf(a.strategy) -
    TIE_BREAKER_ORDER.indexOf(b.strategy)
  );
}

export function formatStrategyTable(table: StrategyTable): string {
  const header = "strategy            component                 total  wasted";
  const lines = table.rows.map((row) => {
    const strategy = row.strategy.padEnd(20, " ");
    const component = row.componentName.padEnd(26, " ");
    const total = String(row.total).padStart(5, " ");
    const wasted = String(row.wasted).padStart(7, " ");
    return `${strategy}${component}${total} ${wasted}`;
  });
  const footer = `recommendation: ${table.recommendation} — ${table.rationale}`;
  return [header, ...lines, footer].join("\n");
}
