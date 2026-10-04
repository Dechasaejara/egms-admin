import Link from "next/link";
import { DataGrid } from "@/components/ui/DataGrid";
import { DetailField, DetailFieldGrid, DetailPanel } from "@/components/ui/DetailLayout";
import type { AdminDashboardExtras } from "@/lib/admin-dashboard";
import { dashboardOutcomeLabel } from "@/lib/dashboard-labels";
import { formatDate, formatQty, localizedLabel } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function AdminDashboardExtrasPanels({
  locale,
  extras,
}: {
  locale: Locale;
  extras: AdminDashboardExtras;
}) {
  const auditTotal =
    extras.auditEvents && typeof extras.auditEvents.total === "number"
      ? extras.auditEvents.total
      : undefined;

  const hasActivityCards =
    extras.activeSessions !== undefined || auditTotal !== undefined;

  return (
    <>
      {hasActivityCards ? (
        <section>
          <div className="mb-4 space-y-1">
            <h2 className="text-sm font-semibold text-ink">
              {t(locale, "overview.activityTitle")}
            </h2>
            <p className="text-sm text-ink-soft">{t(locale, "overview.activityDescription")}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {extras.activeSessions !== undefined ? (
              <article className="card dashboard-metric-card p-5">
                <p className="dashboard-metric-label">{t(locale, "overview.activeSessions")}</p>
                <p className="dashboard-metric-value">
                  {formatQty(extras.activeSessions, locale)}
                </p>
                <p className="dashboard-metric-hint">
                  {t(locale, "overview.metricHint.activeSessions")}
                </p>
              </article>
            ) : null}
            {auditTotal !== undefined ? (
              <Link href="/audit" className="card dashboard-metric-card card-interactive p-5">
                <p className="dashboard-metric-label">{t(locale, "overview.audit24h")}</p>
                <p className="dashboard-metric-value">{formatQty(auditTotal, locale)}</p>
                <p className="dashboard-metric-hint">{t(locale, "overview.auditDrillDown")}</p>
              </Link>
            ) : null}
          </div>
        </section>
      ) : null}

      {extras.failedBatches && extras.failedBatches.length > 0 ? (
        <DetailPanel
          title={t(locale, "overview.failedBatches")}
          description={t(locale, "overview.failedBatchesDesc")}
        >
          <DataGrid
            locale={locale}
            features={{ filters: true, edit: false }}
            rowIds={extras.failedBatches.map((item) => item.id)}
            columns={[
              t(locale, "common.uid"),
              t(locale, "overview.requestId"),
              t(locale, "common.reason"),
              t(locale, "common.quantity"),
            ]}
            empty={t(locale, "overview.noFailedBatches")}
            rows={extras.failedBatches.map((item) => [
              <span key={`${item.id}-id`} className="font-mono">
                {item.id.slice(0, 8)}
              </span>,
              item.requestId ? (
                <span key={`${item.id}-req`} className="font-mono">
                  {item.requestId}
                </span>
              ) : (
                "—"
              ),
              item.reason ?? "—",
              item.quantity ?? "—",
            ])}
          />
        </DetailPanel>
      ) : null}

      {extras.recentUidPolicies && extras.recentUidPolicies.length > 0 ? (
        <DetailPanel
          title={t(locale, "overview.recentUidPolicies")}
          description={t(locale, "overview.recentUidPoliciesDesc")}
        >
          <DataGrid
            locale={locale}
            features={{ filters: true, edit: false }}
            viewHref="/uid-policies/{id}"
            rowIds={extras.recentUidPolicies.map((item) => item.id)}
            columns={[
              t(locale, "common.code"),
              t(locale, "common.name"),
              t(locale, "common.status"),
            ]}
            empty={t(locale, "overview.noRecentUidPolicies")}
            rows={extras.recentUidPolicies.map((item) => [
              <span key={`${item.id}-c`} className="font-mono">
                {item.code ?? item.id.slice(0, 8)}
              </span>,
              localizedLabel(locale, item.nameEn, item.nameAm),
              item.status ?? "—",
            ])}
          />
        </DetailPanel>
      ) : null}

      {extras.auditEvents && Object.keys(extras.auditEvents).length > 1 ? (
        <DetailPanel
          title={t(locale, "overview.auditOutcomes")}
          description={t(locale, "overview.auditOutcomesDesc")}
        >
          <DetailFieldGrid>
            {Object.entries(extras.auditEvents)
              .filter(([key]) => key !== "total")
              .map(([key, value]) => (
                <DetailField
                  key={key}
                  label={dashboardOutcomeLabel(locale, key)}
                  value={typeof value === "number" ? formatQty(value, locale) : String(value)}
                />
              ))}
          </DetailFieldGrid>
        </DetailPanel>
      ) : null}
    </>
  );
}
