"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { statusLabel, t, type Locale } from "@/lib/i18n";
import {
  dashboardFieldLabel,
  type DashboardSeries,
} from "@/lib/dashboard";

const CHART_COLORS = [
  "var(--brand)",
  "var(--accent)",
  "var(--ok)",
  "var(--info)",
  "var(--warn)",
  "var(--bad)",
  "var(--brand-dark)",
];

function seriesTitle(locale: Locale, key: string) {
  const compact = key.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
  const mapped: Record<string, string> = {
    organizations: "overview.orgs",
    organization: "overview.orgs",
    orgs: "overview.orgs",
    products: "overview.products",
    catalog: "overview.products",
    licenses: "overview.licenses",
    stamporders: "overview.stampOrders",
    orders: "overview.stampOrders",
    stamps: "overview.stamps",
    inventory: "overview.stamps",
    users: "overview.users",
    facilities: "overview.facilities",
    queues: "overview.queues",
    counts: "overview.totals",
    totals: "overview.totals",
    status: "overview.breakdown",
  };
  if (mapped[compact]) return t(locale, mapped[compact]);
  for (const [needle, message] of Object.entries(mapped)) {
    if (needle.length > 3 && compact.includes(needle)) return t(locale, message);
  }
  const label = dashboardFieldLabel(key);
  return label === "—" ? t(locale, "overview.breakdown") : label;
}

function ChartTooltip({
  active,
  payload,
  locale,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number }>;
  locale: Locale;
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0];
  return (
    <div className="dashboard-tooltip">
      <p>{statusLabel(locale, row.name)}</p>
      <p>
        {t(locale, "overview.chartCount")}: {row.value ?? 0}
      </p>
    </div>
  );
}

function BreakdownList({
  locale,
  items,
}: {
  locale: Locale;
  items: { name: string; value: number }[];
}) {
  return (
    <ul className="dashboard-legend">
      {items.map((item, index) => (
        <li key={item.name}>
          <span
            className="dashboard-swatch"
            style={{ background: CHART_COLORS[index % CHART_COLORS.length] }}
          />
          <span>{statusLabel(locale, item.name)}</span>
          <span className="font-mono">{item.value}</span>
        </li>
      ))}
    </ul>
  );
}

function DonutChart({
  locale,
  items,
}: {
  locale: Locale;
  items: { name: string; value: number }[];
}) {
  const data = items.map((item) => ({
    ...item,
    name: statusLabel(locale, item.name),
  }));
  return (
    <div className="dashboard-chart">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="58%"
            outerRadius="82%"
            paddingAngle={2}
            stroke="var(--surface)"
            strokeWidth={2}
          >
            {data.map((item) => (
              <Cell
                key={item.name}
                fill={CHART_COLORS[data.indexOf(item) % CHART_COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip content={<ChartTooltip locale={locale} />} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

function StatusBarChart({
  locale,
  items,
}: {
  locale: Locale;
  items: { name: string; value: number }[];
}) {
  const data = items.map((item) => ({
    ...item,
    name: statusLabel(locale, item.name),
  }));
  const tall = Math.max(220, data.length * 36);
  return (
    <div className="dashboard-chart" style={{ height: tall }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16, top: 8, bottom: 8 }}>
          <CartesianGrid stroke="var(--hairline)" horizontal={false} />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={{ fill: "var(--ink-soft)", fontSize: 12 }}
            axisLine={{ stroke: "var(--hairline)" }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={88}
            tick={{ fill: "var(--ink-soft)", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<ChartTooltip locale={locale} />} />
          <Bar dataKey="value" radius={[0, 8, 8, 0]} maxBarSize={22}>
            {data.map((item, index) => (
              <Cell key={item.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DashboardCharts({
  locale,
  series,
}: {
  locale: Locale;
  series: DashboardSeries[];
}) {
  if (series.length === 0) return null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {series.map((entry, index) => {
        const useDonut = entry.items.length <= 6 && entry.items.length >= 2;
        const chart =
          useDonut && index % 2 === 0 ? (
            <DonutChart locale={locale} items={entry.items} />
          ) : (
            <StatusBarChart locale={locale} items={entry.items} />
          );
        return (
          <section key={entry.id} className="card p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
              {t(locale, "overview.breakdown")}
            </p>
            <h2 className="mt-1 font-semibold text-ink">{seriesTitle(locale, entry.key)}</h2>
            {entry.items.some((item) => item.value > 0) ? (
              chart
            ) : (
              <p className="mt-4 text-sm text-ink-soft">{t(locale, "overview.noChart")}</p>
            )}
            <BreakdownList locale={locale} items={entry.items} />
          </section>
        );
      })}
    </div>
  );
}
