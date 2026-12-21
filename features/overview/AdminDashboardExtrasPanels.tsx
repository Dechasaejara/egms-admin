import Link from "next/link";
import { DataGrid } from "@/components/ui/DataGrid";
import { DetailField, DetailFieldGrid, DetailPanel } from "@/components/ui/DetailLayout";
import { DashboardSection } from "@/features/overview/DashboardSection";
import { Surface } from "@/components/ui/Card";
import type { AdminDashboardExtras } from "@/lib/admin-dashboard";
import { dashboardOutcomeLabel } from "@/lib/dashboard-labels";
import { formatDate, formatQty, localizedLabel } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";

export function AdminDashboardActivityAside({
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

  if (!hasActivityCards) return null;

  return (
    <Surface>
      <DashboardSection
        title={t(locale, "overview.activityTitle")}
        description={t(locale, "overview.activityDescription")}
      />
      <div className="mt-4 grid gap-3">
        {extras.activeSessions !== undefined ? (
          <article className="ui-list-row">
            <p className="ui-section-desc">{t(locale, "overview.activeSessions")}</p>
            <p className="ui-metric-value">{formatQty(extras.activeSessions, locale)}</p>
            <p className="ui-section-desc">{t(locale, "overview.metricHint.activeSessions")}</p>
          </article>
        ) : null}
        {auditTotal !== undefined ? (
          <Link href="/audit" className="ui-list-row card-interactive">
            <p className="ui-section-desc">{t(locale, "overview.audit24h")}</p>
            <p className="ui-metric-value">{formatQty(auditTotal, locale)}</p>
            <p className="ui-section-desc">{t(locale, "overview.auditDrillDown")}</p>
          </Link>
        ) : null}
      </div>
    </Surface>
  );
}

export function AdminDashboardExtrasPanels({
  locale,
  extras,
}: {
  locale: Locale;
  extras: AdminDashboardExtras;
}) {
  return (
    <>
      {extras.failedBatches && extras.failedBatches.length > 0 ? (
        <DetailPanel
          title={t(locale, "overview.failedBatches")}
          description={t(locale, "overview.failedBatchesDesc")}
        >
          <DataGrid
            locale={locale}
            features={{ ...SERVER_LIST_GRID_FEATURES, edit: false }}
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
            features={{ ...SERVER_LIST_GRID_FEATURES, edit: false }}
            mobilePrimaryColumnId="column-1"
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
