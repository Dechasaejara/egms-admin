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
import { CHART_COLORS } from "@/components/overview/DashboardCharts";
import { formatQty } from "@/lib/format";
import { statusLabel, t, type Locale } from "@/lib/i18n";
import type { OverviewStampStatusCount } from "@/lib/overview-stamp-dashboard-params";

type ChartRow = {
  status: string;
  label: string;
  count: number;
  share: number;
};

function ChartTooltip({
  locale,
  active,
  payload,
}: {
  locale: Locale;
  active?: boolean;
  payload?: Array<{ payload?: ChartRow }>;
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  return (
    <div className="dashboard-tooltip">
      <p>{row.label}</p>
      <p>{formatQty(row.count, locale)}</p>
      <p>{row.share}%</p>
    </div>
  );
}

export function OverviewStampStatusChart({
  locale,
  rows,
  selectedStatus,
  total,
}: {
  locale: Locale;
  rows: OverviewStampStatusCount[];
  selectedStatus?: string;
  total: number;
}) {
  const denominator = total > 0 ? total : 1;
  const data: ChartRow[] = rows
    .filter((row) => row.count > 0)
    .map((row) => ({
      status: row.status,
      label: statusLabel(locale, row.status),
      count: row.count,
      share: Math.round((row.count / denominator) * 1000) / 10,
    }));

  if (!data.length) {
    return (
      <p className="text-sm text-ink-soft">{t(locale, "overview.stampLiveEmpty")}</p>
    );
  }

  const donutData = data.slice(0, 8);

  return (
    <div className="dashboard-lome-charts-row overview-stamp-charts">
      <article className="card dashboard-lome-chart-card ui-surface-pad">
        <h3 className="ui-section-title">{t(locale, "overview.stampLiveMix")}</h3>
        <p className="ui-section-desc">{t(locale, "overview.stampLiveMixDesc")}</p>
        <div className="dashboard-lome-donut-wrap">
          <div className="dashboard-lome-donut-chart">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="count"
                  nameKey="label"
                  innerRadius="58%"
                  outerRadius="82%"
                  paddingAngle={2}
                  stroke="var(--surface)"
                  strokeWidth={2}
                >
                  {donutData.map((row, index) => (
                    <Cell
                      key={row.status}
                      fill={CHART_COLORS[index % CHART_COLORS.length]}
                      opacity={
                        selectedStatus && row.status !== selectedStatus ? 0.35 : 1
                      }
                    />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip locale={locale} />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="dashboard-lome-donut-total">
            <span className="ui-metric-value">{formatQty(total, locale)}</span>
            <span className="ui-section-desc">{t(locale, "overview.totalLabel")}</span>
          </div>
          <ul className="dashboard-lome-donut-legend">
            {donutData.map((row, index) => (
              <li key={row.status}>
                <span
                  className="overview-stamp-legend-swatch"
                  style={{ background: CHART_COLORS[index % CHART_COLORS.length] }}
                  aria-hidden
                />
                <span className="dashboard-lome-legend-label">{row.label}</span>
                <span className="font-mono text-sm">{formatQty(row.count, locale)}</span>
              </li>
            ))}
          </ul>
        </div>
      </article>

      <article className="card dashboard-lome-chart-card ui-surface-pad">
        <h3 className="ui-section-title">{t(locale, "overview.stampLiveRank")}</h3>
        <p className="ui-section-desc">{t(locale, "overview.stampLiveRankDesc")}</p>
        <div className="dashboard-lome-chart-area">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data.slice(0, 10)}
              layout="vertical"
              margin={{ top: 8, right: 16, left: 4, bottom: 8 }}
            >
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" tick={{ fill: "var(--muted)", fontSize: 11 }} />
              <YAxis
                type="category"
                dataKey="label"
                width={120}
                tick={{ fill: "var(--muted)", fontSize: 11 }}
              />
              <Tooltip content={<ChartTooltip locale={locale} />} />
              <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                {data.slice(0, 10).map((row, index) => (
                  <Cell
                    key={row.status}
                    fill={
                      selectedStatus && row.status === selectedStatus
                        ? CHART_COLORS[1]
                        : CHART_COLORS[index % CHART_COLORS.length]
                    }
                    opacity={
                      selectedStatus && row.status !== selectedStatus ? 0.4 : 1
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </article>
    </div>
  );
}
