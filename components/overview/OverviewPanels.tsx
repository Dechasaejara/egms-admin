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

  return <DashboardCharts locale={locale} series={model.series} />;
}
