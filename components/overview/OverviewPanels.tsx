import Link from "next/link";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { NavIcon } from "@/components/layout/NavIcon";
import { DashboardCharts } from "@/components/overview/DashboardCharts";
import { getAdminDashboard } from "@/lib/api/dashboard";
import { getHealth } from "@/lib/api/health";
import {
  dashboardFieldLabel,
  mergeGatewayHealth,
  normalizeAdminDashboard,
} from "@/lib/dashboard";
import { formatDate, formatQty } from "@/lib/format";
import { query, queryPublic } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

function metricTitle(locale: Locale, key: string) {
  const compact = key.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
  const mapped: Record<string, string> = {
    organizations: "overview.orgs",
    organization: "overview.orgs",
    orgs: "overview.orgs",
    pendingkyc: "overview.kyc",
    kyc: "overview.kyc",
    products: "overview.products",
    productspending: "overview.productsPending",
    pendingproducts: "overview.productsPending",
    catalog: "overview.products",
    licenses: "overview.licenses",
    licenseapps: "overview.licenseApps",
    pendinglicenses: "overview.licenseApps",
    stamporders: "overview.stampOrders",
    stampsubmitted: "overview.stampSubmitted",
    pendingorders: "overview.stampSubmitted",
    stamps: "overview.stamps",
    inventoryexceptions: "overview.inventoryExceptions",
    exceptions: "overview.inventoryExceptions",
    users: "overview.users",
    facilities: "overview.facilities",
    alerts: "overview.alerts",
    cases: "overview.cases",
    scans: "overview.scans",
    reports: "overview.reports",
    jobs: "overview.jobs",
  };
  if (mapped[compact]) return t(locale, mapped[compact]);
  for (const [needle, message] of Object.entries(mapped)) {
    if (needle.length > 4 && compact.includes(needle)) return t(locale, message);
  }
  const label = dashboardFieldLabel(key);
  return label === "—" ? key : label;
}

export async function OverviewDashboard({ locale }: { locale: Locale }) {
  const [dashboard, health] = await Promise.all([
    query((token) => getAdminDashboard(token)),
    queryPublic(() => getHealth()),
  ]);

  if (!dashboard.ok) {
    return <PageFailure locale={locale} error={dashboard.error} />;
  }

  const model = mergeGatewayHealth(
    normalizeAdminDashboard(dashboard.data),
    health.ok ? health.data : undefined,
  );
  const empty =
    model.metrics.length === 0 &&
    model.series.length === 0 &&
    !model.healthStatus &&
    model.healthItems.length === 0;

  return (
    <div className="space-y-8">
      <section className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
              {t(locale, "overview.health")}
            </p>
            <h2 className="mt-1 font-semibold text-ink">{t(locale, "common.gateway")}</h2>
            {model.generatedAt ? (
              <p className="mt-1 text-xs text-muted">
                {t(locale, "overview.asOf", { when: formatDate(model.generatedAt, locale) })}
              </p>
            ) : null}
          </div>
          {model.healthStatus ? (
            <StatusBadge status={model.healthStatus} locale={locale} />
          ) : null}
        </div>
        {model.healthItems.length ? (
          <ul className="dashboard-services">
            {model.healthItems.map((item) => (
              <li key={item.name}>
                <span>{dashboardFieldLabel(item.name)}</span>
                <StatusBadge status={item.status} locale={locale} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 max-w-2xl text-sm text-ink-soft">
            {t(locale, "overview.gatewayBody")}
          </p>
        )}
        {!health.ok && !model.healthStatus ? (
          <div className="mt-3">
            <SectionFailure locale={locale} error={health.error} />
          </div>
        ) : null}
      </section>

      {empty ? (
        <p className="text-sm text-ink-soft">{t(locale, "overview.empty")}</p>
      ) : null}

      {model.metrics.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {model.metrics.map((metric) => {
            const body = (
              <>
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-ink-soft">
                    {metricTitle(locale, metric.key)}
                  </p>
                  <span className="stat-icon">
                    <NavIcon name={metric.icon} className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-4 text-3xl font-semibold tracking-tight text-ink">
                  {formatQty(metric.value, locale)}
                </p>
              </>
            );
            const className = `card p-5 ${metric.queue ? "card-queue" : ""} ${
              metric.href ? "card-interactive" : ""
            }`;
            return metric.href ? (
              <Link key={metric.id} href={metric.href} className={className}>
                {body}
              </Link>
            ) : (
              <div key={metric.id} className={className}>
                {body}
              </div>
            );
          })}
        </div>
      ) : null}

      <DashboardCharts locale={locale} series={model.series} />
    </div>
  );
}
