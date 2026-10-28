import type { DashboardMetric, DashboardSeries } from "@/lib/dashboard";
import { dashboardFieldLabel } from "@/lib/dashboard";
import { statusLabel } from "@/lib/i18n";
import { titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

function compactKey(key: string) {
  return key.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

function pathRoot(path: string) {
  return path.split(".")[0] ?? path;
}

const DOMAIN_LABEL: Record<string, string> = {
  users: "overview.users",
  organizations: "overview.orgs",
  organization: "overview.orgs",
  orgs: "overview.orgs",
  uidpolicies: "overview.uidPolicies",
  uidpolicy: "overview.uidPolicies",
  stampinventory: "overview.stampInventory",
  inventory: "overview.stampInventory",
  stamps: "overview.stamps",
  uidbatches: "overview.uidBatches",
  batches: "overview.uidBatches",
  activesessions: "overview.activeSessions",
  auditevents: "overview.audit24h",
  auditlast24hours: "overview.audit24h",
  bystatus: "common.status",
  failedbatches: "overview.failedBatches",
  products: "overview.products",
  facilities: "overview.facilities",
  licenses: "overview.licenses",
  stamporders: "overview.stampOrders",
  sessions: "overview.activeSessions",
};

const DOMAIN_HINT: Record<string, string> = {
  users: "overview.metricHint.users",
  organizations: "overview.metricHint.orgs",
  organization: "overview.metricHint.orgs",
  orgs: "overview.metricHint.orgs",
  uidpolicies: "overview.metricHint.uidPolicies",
  uidpolicy: "overview.metricHint.uidPolicies",
  stampinventory: "overview.metricHint.stampInventory",
  inventory: "overview.metricHint.stampInventory",
  stamps: "overview.metricHint.stampInventory",
  uidbatches: "overview.metricHint.uidBatches",
  batches: "overview.metricHint.uidBatches",
  activesessions: "overview.metricHint.activeSessions",
  auditevents: "overview.metricHint.auditEvents",
  failedbatches: "overview.metricHint.failedBatches",
  products: "overview.metricHint.products",
  facilities: "overview.metricHint.facilities",
  licenses: "overview.metricHint.licenses",
  stamporders: "overview.metricHint.stampOrders",
};

const SERIES_TITLE: Record<string, string> = {
  users: "overview.series.usersByStatus",
  organizations: "overview.series.orgsByStatus",
  orgs: "overview.series.orgsByStatus",
  uidpolicies: "overview.series.uidPoliciesByStatus",
  stampinventory: "overview.series.stampInventoryByStatus",
  inventory: "overview.series.stampInventoryByStatus",
  stamps: "overview.series.stampInventoryByStatus",
  uidbatches: "overview.series.uidBatchesByStatus",
  batches: "overview.series.uidBatchesByStatus",
  auditevents: "overview.series.auditOutcomes",
};

const SERIES_DESCRIPTION: Record<string, string> = {
  users: "overview.series.usersByStatusDesc",
  organizations: "overview.series.orgsByStatusDesc",
  orgs: "overview.series.orgsByStatusDesc",
  uidpolicies: "overview.series.uidPoliciesByStatusDesc",
  stampinventory: "overview.series.stampInventoryByStatusDesc",
  inventory: "overview.series.stampInventoryByStatusDesc",
  stamps: "overview.series.stampInventoryByStatusDesc",
  uidbatches: "overview.series.uidBatchesByStatusDesc",
  batches: "overview.series.uidBatchesByStatusDesc",
  auditevents: "overview.series.auditOutcomesDesc",
};

const METRIC_TITLE: Record<string, string> = {
  pendingkyc: "overview.kyc",
  kyc: "overview.kyc",
  productspending: "overview.productsPending",
  pendingproducts: "overview.productsPending",
  licenseapps: "overview.licenseApps",
  pendinglicenses: "overview.licenseApps",
  stampsubmitted: "overview.stampSubmitted",
  pendingorders: "overview.stampSubmitted",
  inventoryexceptions: "overview.inventoryExceptions",
  exceptions: "overview.inventoryExceptions",
};

function translateKey(locale: Locale, key: string) {
  const label = t(locale, key);
  return label === key ? undefined : label;
}

function leafLabel(locale: Locale, leaf: string) {
  const mapped = translateKey(locale, DOMAIN_LABEL[compactKey(leaf)] ?? "");
  if (mapped) return mapped;
  const labeled = statusLabel(locale, leaf);
  if (labeled !== leaf) return labeled;
  return titleCase(leaf.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[._-]+/g, " "));
}

export function dashboardDomainLabel(locale: Locale, path: string) {
  const domain = compactKey(pathRoot(path));
  return translateKey(locale, DOMAIN_LABEL[domain] ?? "") ?? dashboardFieldLabel(pathRoot(path));
}

export function dashboardMetricTitle(
  locale: Locale,
  metric: Pick<DashboardMetric, "id" | "key">,
) {
  const path = metric.id || metric.key;
  const parts = path.split(".").filter(Boolean);

  if (parts.length >= 2) {
    if (compactKey(parts[0]) === "platform") {
      const metricParts = parts.slice(1);
      const leaf = compactKey(metricParts[metricParts.length - 1] ?? "");
      const displayParts =
        metricParts.length > 1 && ["total", "count", "value"].includes(leaf)
          ? metricParts.slice(0, -1)
          : metricParts;
      return displayParts.map((part) => leafLabel(locale, part)).join(" · ");
    }
    const domain = dashboardDomainLabel(locale, parts[0]);
    return `${domain} · ${parts.slice(1).map((part) => leafLabel(locale, part)).join(" · ")}`;
  }

  const compact = compactKey(path);
  const mapped = METRIC_TITLE[compact] ?? DOMAIN_LABEL[compact];
  if (mapped) {
    const label = translateKey(locale, mapped);
    if (label) return label;
  }

  const labeled = statusLabel(locale, metric.key);
  if (labeled !== metric.key) return labeled;

  const field = dashboardFieldLabel(path);
  return field === "—" ? titleCase(path) : field;
}

export function dashboardMetricHint(
  locale: Locale,
  metric: Pick<DashboardMetric, "id" | "key">,
) {
  const path = metric.id || metric.key;
  const domain = compactKey(pathRoot(path));
  const hintKey = DOMAIN_HINT[domain];
  if (!hintKey) return undefined;
  return translateKey(locale, hintKey);
}

export function dashboardMetricGroupKey(metric: Pick<DashboardMetric, "id" | "key">) {
  return compactKey(pathRoot(metric.id || metric.key));
}

export function dashboardMetricGroupLabel(locale: Locale, groupKey: string) {
  return translateKey(locale, DOMAIN_LABEL[groupKey] ?? "") ?? dashboardFieldLabel(groupKey);
}

export type DashboardSeriesPresentation = {
  eyebrow: string;
  title: string;
  description?: string;
};

export function dashboardSeriesPresentation(
  locale: Locale,
  series: Pick<DashboardSeries, "id" | "key">,
): DashboardSeriesPresentation {
  const path = series.id || series.key;
  const domain = compactKey(pathRoot(path));
  const eyebrow = dashboardDomainLabel(locale, path);

  const titleKey = SERIES_TITLE[domain] ?? SERIES_TITLE[compactKey(series.key)];
  const title =
    (titleKey ? translateKey(locale, titleKey) : undefined) ??
    `${dashboardDomainLabel(locale, path)} · ${t(locale, "overview.breakdown")}`;

  const descKey = SERIES_DESCRIPTION[domain] ?? SERIES_DESCRIPTION[compactKey(series.key)];
  const description = descKey ? translateKey(locale, descKey) : undefined;

  return { eyebrow, title, description };
}

export function dashboardOutcomeLabel(locale: Locale, key: string) {
  const labeled = statusLabel(locale, key);
  if (labeled !== key) return labeled;
  return titleCase(key.replace(/[._-]+/g, " "));
}
