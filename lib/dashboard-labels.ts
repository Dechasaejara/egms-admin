import type { DashboardMetric, DashboardSeries } from "@/lib/dashboard";
import { dashboardFieldLabel } from "@/lib/dashboard";
import { statusLabel, t, type Locale } from "@/lib/i18n";
import { titleCase } from "@/lib/format";

function compactKey(key: string) {
  return key.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

function pathRoot(path: string) {
  return path.split(".")[0] ?? path;
}

const PATH_PREFIX_SKIP = new Set([
  "dashboard",
  "platform",
  "data",
  "registry",
  "totals",
  "summary",
  "national",
  "metrics",
]);

const DOMAIN_LABEL: Record<string, string> = {
  users: "overview.users",
  organizations: "overview.orgs",
  organization: "overview.orgs",
  orgs: "overview.orgs",
  uidpolicies: "overview.uidPolicies",
  uidpolicy: "overview.uidPolicies",
  stampinventory: "overview.stampInventory",
  inventory: "overview.stampInventory",
  stamps: "overview.stampInventory",
  uidbatches: "overview.uidBatches",
  batches: "overview.uidBatches",
  activesessions: "overview.activeSessions",
  auditevents: "overview.audit24h",
  auditlast24hours: "overview.audit24h",
  audit: "overview.audit24h",
  bystatus: "overview.byStatus",
  byoutcome: "overview.byOutcome",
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
  audit: "overview.series.auditOutcomes",
  products: "overview.series.productsByStatus",
  facilities: "overview.series.facilitiesByStatus",
  licenses: "overview.series.licensesByStatus",
  stamporders: "overview.series.stampOrdersByStatus",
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
  audit: "overview.series.auditOutcomesDesc",
  products: "overview.series.productsByStatusDesc",
  facilities: "overview.series.facilitiesByStatusDesc",
  licenses: "overview.series.licensesByStatusDesc",
  stamporders: "overview.series.stampOrdersByStatusDesc",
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
  return titleCase(
    leaf
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
      .replace(/\bby(?=(outcome|status|type|category|domain)\b)/gi, "by ")
      .replace(/[._-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

/** Strip envelope segments so titles follow backend entity keys (users, organizations, …). */
export function normalizeDashboardSeriesPath(path: string) {
  const parts = path.split(".").filter(Boolean);
  while (parts.length > 0 && PATH_PREFIX_SKIP.has(compactKey(parts[0]))) {
    parts.shift();
  }
  while (
    parts.length > 1 &&
    ["total", "count", "value", "summary"].includes(compactKey(parts[parts.length - 1]))
  ) {
    parts.pop();
  }
  return parts.join(".");
}

function seriesDomainKey(path: string, seriesKey: string) {
  const normalized = normalizeDashboardSeriesPath(path);
  const root = compactKey(pathRoot(normalized || path));
  if (SERIES_TITLE[root]) return root;
  const fromPath = compactKey(normalized.replace(/\./g, ""));
  if (SERIES_TITLE[fromPath]) return fromPath;
  return compactKey(seriesKey) || root;
}

export function dashboardDomainLabel(locale: Locale, path: string) {
  const normalized = normalizeDashboardSeriesPath(path);
  const domain = compactKey(pathRoot(normalized || path));
  return translateKey(locale, DOMAIN_LABEL[domain] ?? "") ?? dashboardFieldLabel(pathRoot(normalized || path));
}

export function dashboardMetricTitle(
  locale: Locale,
  metric: Pick<DashboardMetric, "id" | "key">,
) {
  const path = metric.id || metric.key;
  const normalized = normalizeDashboardSeriesPath(path);
  const parts = normalized.split(".").filter(Boolean);

  if (parts.length >= 2) {
    const tail = parts.slice(1);
    if (tail.length === 1 && /^(total|count|value|summary)$/i.test(tail[0])) {
      return dashboardDomainLabel(locale, parts[0]);
    }
    const domain = dashboardDomainLabel(locale, parts[0]);
    return `${domain} · ${tail.map((part) => leafLabel(locale, part)).join(" · ")}`;
  }

  const compact = compactKey(normalized || path);
  const mapped = METRIC_TITLE[compact] ?? DOMAIN_LABEL[compact];
  if (mapped) {
    const label = translateKey(locale, mapped);
    if (label) return label;
  }

  const labeled = statusLabel(locale, metric.key);
  if (labeled !== metric.key) return labeled;

  const field = dashboardFieldLabel(normalized || path);
  return field === "—" ? titleCase(path) : field;
}

export function dashboardMetricHint(
  locale: Locale,
  metric: Pick<DashboardMetric, "id" | "key">,
) {
  const path = metric.id || metric.key;
  const domain = seriesDomainKey(path, metric.key);
  const hintKey = DOMAIN_HINT[domain];
  if (!hintKey) return undefined;
  return translateKey(locale, hintKey);
}

export function dashboardMetricGroupKey(metric: Pick<DashboardMetric, "id" | "key">) {
  const path = normalizeDashboardSeriesPath(metric.id || metric.key);
  return compactKey(pathRoot(path || metric.key));
}

export function dashboardMetricGroupLabel(locale: Locale, groupKey: string) {
  return translateKey(locale, DOMAIN_LABEL[groupKey] ?? "") ?? dashboardFieldLabel(groupKey);
}

export type DashboardSeriesPresentation = {
  eyebrow: string;
  title: string;
  description?: string;
};

function titleFromPath(locale: Locale, path: string, seriesKey: string) {
  const normalized = normalizeDashboardSeriesPath(path);
  const domainKey = seriesDomainKey(path, seriesKey);
  const mapped = SERIES_TITLE[domainKey];
  if (mapped) {
    const label = translateKey(locale, mapped);
    if (label) return label;
  }

  const parts = normalized.split(".").filter(Boolean);
  if (parts.length >= 2) {
    const domain = dashboardDomainLabel(locale, parts[0]);
    const tail = parts.slice(1).map((part) => leafLabel(locale, part)).join(" · ");
    return `${domain} · ${tail}`;
  }

  if (parts.length === 1) {
    const single = parts[0];
    const singleKey = compactKey(single);
    const byStatus = translateKey(locale, SERIES_TITLE[singleKey] ?? "");
    if (byStatus) return byStatus;
    return `${dashboardDomainLabel(locale, single)} · ${t(locale, "overview.byStatus")}`;
  }

  return dashboardFieldLabel(normalized || path || seriesKey);
}

export function dashboardSeriesPresentation(
  locale: Locale,
  series: Pick<DashboardSeries, "id" | "key" | "backendLabel">,
): DashboardSeriesPresentation {
  const path = series.id || series.key;
  const normalized = normalizeDashboardSeriesPath(path);
  const domainKey = seriesDomainKey(path, series.key);
  const eyebrow = dashboardDomainLabel(locale, normalized || path);

  const title = series.backendLabel?.trim() || titleFromPath(locale, path, series.key);

  const descKey = SERIES_DESCRIPTION[domainKey];
  const description = descKey ? translateKey(locale, descKey) : undefined;

  return { eyebrow, title, description };
}

/** Lower = prefer for hero donut (registry series before generic platform buckets). */
export function dashboardSeriesHeroPriority(series: Pick<DashboardSeries, "id" | "key">) {
  const path = normalizeDashboardSeriesPath(series.id || series.key);
  const domainKey = seriesDomainKey(path, series.key);
  if (SERIES_TITLE[domainKey]) return 0;
  if (!path || path === "status" || domainKey === "platform" || domainKey === "dashboard") return 100;
  return 40;
}

export function dashboardOutcomeLabel(locale: Locale, key: string) {
  const labeled = statusLabel(locale, key);
  if (labeled !== key) return labeled;
  return leafLabel(locale, key);
}
