"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { statusLabel, t, type Locale } from "@/lib/i18n";
import {
  type DashboardSeries,
} from "@/lib/dashboard";
import { dashboardSeriesPresentation } from "@/lib/dashboard-labels";
import {
  DASHBOARD_CHART_TYPES,
  defaultChartType,
  groupSeriesByTab,
  type DashboardChartType,
  type DashboardTabId,
  visibleDashboardTabs,
} from "@/lib/dashboard-tabs";
import { useMemo, useState } from "react";

export const CHART_COLORS = [
  "var(--primary)",
  "var(--accent)",
  "var(--success)",
  "var(--info)",
  "var(--warning)",
  "var(--error)",
  "var(--primary-dark)",
];

type ChartItem = { name: string; value: number };

function tabLabel(locale: Locale, tab: DashboardTabId) {
  return t(locale, `overview.tab.${tab}`);
}

function chartTypeLabel(locale: Locale, type: DashboardChartType) {
  return t(locale, `overview.chartType.${type}`);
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
      <p>{row.name}</p>
      <p>
        {t(locale, "overview.chartCount")}: {row.value ?? 0}
      </p>
    </div>
  );
}

function BreakdownList({ locale, items }: { locale: Locale; items: ChartItem[] }) {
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

function labeledItems(locale: Locale, items: ChartItem[]) {
  return items.map((item) => ({
    ...item,
    label: statusLabel(locale, item.name),
  }));
}

function DonutChart({ locale, items }: { locale: Locale; items: ChartItem[] }) {
  const data = labeledItems(locale, items);
  return (
    <div className="dashboard-chart">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="label"
            innerRadius="58%"
            outerRadius="82%"
            paddingAngle={2}
            stroke="var(--background-canvas)"
            strokeWidth={2}
          >
            {data.map((item, index) => (
              <Cell key={item.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip content={<ChartTooltip locale={locale} />} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

function PieChartView({ locale, items }: { locale: Locale; items: ChartItem[] }) {
  const data = labeledItems(locale, items);
  return (
    <div className="dashboard-chart">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="label"
            outerRadius="82%"
            paddingAngle={1}
            stroke="var(--background-canvas)"
            strokeWidth={2}
          >
            {data.map((item, index) => (
              <Cell key={item.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip content={<ChartTooltip locale={locale} />} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

function VerticalBarChart({ locale, items }: { locale: Locale; items: ChartItem[] }) {
  const data = labeledItems(locale, items);
  return (
    <div className="dashboard-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ left: 8, right: 16, top: 8, bottom: 8 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "var(--foreground-soft)", fontSize: 11 }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
            interval={0}
            angle={data.length > 4 ? -24 : 0}
            textAnchor={data.length > 4 ? "end" : "middle"}
            height={data.length > 4 ? 56 : 32}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: "var(--foreground-soft)", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<ChartTooltip locale={locale} />} />
          <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={40}>
            {data.map((item, index) => (
              <Cell key={item.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function HorizontalBarChart({ locale, items }: { locale: Locale; items: ChartItem[] }) {
  const data = labeledItems(locale, items);
  const tall = Math.max(220, data.length * 36);
  return (
    <div className="dashboard-chart" style={{ height: tall }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16, top: 8, bottom: 8 }}>
          <CartesianGrid stroke="var(--border)" horizontal={false} />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={{ fill: "var(--foreground-soft)", fontSize: 12 }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="label"
            width={96}
            tick={{ fill: "var(--foreground-soft)", fontSize: 12 }}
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

function LineChartView({ locale, items }: { locale: Locale; items: ChartItem[] }) {
  const data = labeledItems(locale, items);
  return (
    <div className="dashboard-chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ left: 8, right: 16, top: 8, bottom: 8 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "var(--foreground-soft)", fontSize: 11 }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
            interval={0}
            angle={data.length > 4 ? -24 : 0}
            textAnchor={data.length > 4 ? "end" : "middle"}
            height={data.length > 4 ? 56 : 32}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: "var(--foreground-soft)", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<ChartTooltip locale={locale} />} />
          <Line
            type="monotone"
            dataKey="value"
            stroke="var(--primary)"
            strokeWidth={2.5}
            dot={{ fill: "var(--primary)", r: 4 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function AreaChartView({ locale, items }: { locale: Locale; items: ChartItem[] }) {
  const data = labeledItems(locale, items);
  return (
    <div className="dashboard-chart">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ left: 8, right: 16, top: 8, bottom: 8 }}>
          <defs>
            <linearGradient id="dashboardAreaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "var(--foreground-soft)", fontSize: 11 }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
            interval={0}
            angle={data.length > 4 ? -24 : 0}
            textAnchor={data.length > 4 ? "end" : "middle"}
            height={data.length > 4 ? 56 : 32}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: "var(--foreground-soft)", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<ChartTooltip locale={locale} />} />
          <Area
            type="monotone"
            dataKey="value"
            stroke="var(--primary)"
            strokeWidth={2}
            fill="url(#dashboardAreaFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function ChartRenderer({
  locale,
  type,
  items,
}: {
  locale: Locale;
  type: DashboardChartType;
  items: ChartItem[];
}) {
  switch (type) {
    case "donut":
      return <DonutChart locale={locale} items={items} />;
    case "pie":
      return <PieChartView locale={locale} items={items} />;
    case "bar":
      return <VerticalBarChart locale={locale} items={items} />;
    case "barHorizontal":
      return <HorizontalBarChart locale={locale} items={items} />;
    case "line":
      return <LineChartView locale={locale} items={items} />;
    case "area":
      return <AreaChartView locale={locale} items={items} />;
  }
}

function ChartTypeRail({
  locale,
  value,
  onChange,
}: {
  locale: Locale;
  value: DashboardChartType;
  onChange: (type: DashboardChartType) => void;
}) {
  return (
    <div className="dashboard-chart-type-rail" role="group" aria-label={t(locale, "overview.chartTypeLabel")}>
      {DASHBOARD_CHART_TYPES.map((type) => (
        <button
          key={type}
          type="button"
          className="dashboard-chart-type"
          data-state={value === type ? "active" : "idle"}
          aria-pressed={value === type}
          onClick={() => onChange(type)}
        >
          {chartTypeLabel(locale, type)}
        </button>
      ))}
    </div>
  );
}

function DashboardChartCard({
  locale,
  entry,
  seriesIndex,
}: {
  locale: Locale;
  entry: DashboardSeries;
  seriesIndex: number;
}) {
  const hasData = entry.items.some((item) => item.value > 0);
  const [chartType, setChartType] = useState<DashboardChartType>(() =>
    defaultChartType(entry.items, seriesIndex),
  );
  const presentation = dashboardSeriesPresentation(locale, entry);

  return (
    <article className="card dashboard-chart-card p-5">
      <div className="dashboard-chart-card-head">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
            {presentation.eyebrow}
          </p>
          <h3 className="mt-1 font-semibold text-ink">{presentation.title}</h3>
          {presentation.description ? (
            <p className="mt-1 text-sm text-ink-soft">{presentation.description}</p>
          ) : null}
        </div>
      </div>
      <ChartTypeRail locale={locale} value={chartType} onChange={setChartType} />
      {hasData ? (
        <ChartRenderer locale={locale} type={chartType} items={entry.items} />
      ) : (
        <p className="mt-4 text-sm text-ink-soft">{t(locale, "overview.noChart")}</p>
      )}
      <BreakdownList locale={locale} items={entry.items} />
    </article>
  );
}

export function DashboardChartTabs({
  locale,
  series,
}: {
  locale: Locale;
  series: DashboardSeries[];
}) {
  const tabs = useMemo(() => visibleDashboardTabs(series), [series]);
  const groups = useMemo(() => groupSeriesByTab(series), [series]);
  const [activeTab, setActiveTab] = useState<DashboardTabId>(() => tabs[0] ?? "registry");

  const resolvedTab = tabs.includes(activeTab) ? activeTab : tabs[0];
  const activeSeries = resolvedTab ? (groups.get(resolvedTab) ?? []) : [];

  if (series.length === 0) {
    return (
      <section className="card p-5 sm:p-6">
        <p className="text-sm text-ink-soft">{t(locale, "overview.noChart")}</p>
      </section>
    );
  }

  return (
    <section className="card dashboard-tabs-card p-5 sm:p-6">
      <div className="dashboard-tabs-head">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
            {t(locale, "overview.chartsEyebrow")}
          </p>
          <h2 className="mt-1 font-semibold text-ink">{t(locale, "overview.chartsTitle")}</h2>
          <p className="mt-1 text-sm text-ink-soft">{t(locale, "overview.chartsDescription")}</p>
        </div>
      </div>

      {tabs.length > 1 ? (
        <div className="dashboard-tab-rail" role="tablist" aria-label={t(locale, "overview.analytics")}>
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              id={`dashboard-tab-${tab}`}
              aria-selected={resolvedTab === tab}
              aria-controls={`dashboard-panel-${tab}`}
              className="dashboard-tab"
              data-state={resolvedTab === tab ? "active" : "idle"}
              onClick={() => setActiveTab(tab)}
            >
              {tabLabel(locale, tab)}
            </button>
          ))}
        </div>
      ) : null}

      <div
        id={resolvedTab ? `dashboard-panel-${resolvedTab}` : undefined}
        role="tabpanel"
        aria-labelledby={resolvedTab ? `dashboard-tab-${resolvedTab}` : undefined}
        className="dashboard-tab-panel"
      >
        <div className="grid gap-4 lg:grid-cols-2">
          {activeSeries.map((entry, index) => (
            <DashboardChartCard
              key={entry.id}
              locale={locale}
              entry={entry}
              seriesIndex={index}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
