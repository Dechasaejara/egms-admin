import type { DashboardSeries } from "@/lib/dashboard";

export type DashboardTabId = "registry" | "licensing" | "operations" | "compliance" | "other";

export type DashboardChartType =
  | "donut"
  | "pie"
  | "bar"
  | "barHorizontal"
  | "line"
  | "area";

export const DASHBOARD_CHART_TYPES: DashboardChartType[] = [
  "donut",
  "pie",
  "bar",
  "barHorizontal",
  "line",
  "area",
];

const TAB_MATCHERS: Record<Exclude<DashboardTabId, "other">, RegExp[]> = {
  registry: [/org|product|catalog|facilit|user|member|region|zone/i],
  licensing: [/licen|stamp|order|uid/i],
  operations: [/queue|job|workflow|inventory|exception|return|batch/i],
  compliance: [/alert|case|verif|scan|report|audit|compliance|risk/i],
};

export function classifyDashboardSeries(key: string): DashboardTabId {
  for (const [tab, patterns] of Object.entries(TAB_MATCHERS) as [
    Exclude<DashboardTabId, "other">,
    RegExp[],
  ][]) {
    if (patterns.some((pattern) => pattern.test(key))) return tab;
  }
  return "other";
}

export function groupSeriesByTab(series: DashboardSeries[]) {
  const groups = new Map<DashboardTabId, DashboardSeries[]>();
  for (const entry of series) {
    const tab = classifyDashboardSeries(entry.key);
    const list = groups.get(tab) ?? [];
    list.push(entry);
    groups.set(tab, list);
  }
  return groups;
}

export function visibleDashboardTabs(series: DashboardSeries[]): DashboardTabId[] {
  const order: DashboardTabId[] = [
    "registry",
    "licensing",
    "operations",
    "compliance",
    "other",
  ];
  const groups = groupSeriesByTab(series);
  return order.filter((tab) => (groups.get(tab)?.length ?? 0) > 0);
}

const ROTATION_COMPACT: DashboardChartType[] = [
  "donut",
  "area",
  "bar",
  "pie",
  "line",
  "barHorizontal",
];

const ROTATION_EXPANDED: DashboardChartType[] = [
  "barHorizontal",
  "line",
  "area",
  "bar",
  "donut",
  "pie",
];

export function defaultChartType(
  items: { name: string; value: number }[],
  seriesIndex = 0,
): DashboardChartType {
  const count = items.length;
  if (count <= 1) return "bar";

  const pool = count <= 6 ? ROTATION_COMPACT : ROTATION_EXPANDED;
  return pool[seriesIndex % pool.length];
}
