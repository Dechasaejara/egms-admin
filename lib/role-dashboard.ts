import type { AdminDashboardPayload } from "@/lib/api/types";
import { TAX_DASHBOARD_QUEUE_KEYS } from "@/lib/persona-dashboard";

export type DashboardAttentionItem = {
  key: string;
  message: string;
  href?: string;
};

export type DashboardQueueItem = {
  key: string;
  count: number;
  href: string;
  labelKey: string;
};

const QUEUE_ROUTES: Record<string, { href: string; labelKey: string }> = {
  kycReview: { href: "/organizations", labelKey: "overview.kyc" },
  registrationApproval: { href: "/organizations", labelKey: "overview.registrationApproval" },
  productApproval: { href: "/catalog", labelKey: "overview.productsPending" },
  licenseReview: { href: "/licenses", labelKey: "overview.licenseApps" },
  stampOrderReview: { href: "/stamps/orders", labelKey: "overview.stampSubmitted" },
  stampReturnReview: { href: "/inventory", labelKey: "inventory.returnTitle" },
  facilityApproval: { href: "/facilities", labelKey: "overview.facilities" },
  alerts: { href: "/compliance/alerts", labelKey: "overview.alerts" },
  cases: { href: "/compliance/cases", labelKey: "overview.cases" },
  inspections: { href: "/compliance/cases", labelKey: "overview.inspections" },
  enforcement: { href: "/compliance/cases", labelKey: "overview.enforcement" },
  fieldAssignments: { href: "/compliance/cases", labelKey: "overview.fieldAssignments" },
  citizenReports: { href: "/compliance/reports", labelKey: "overview.citizenReports" },
};

const ATTENTION_ROUTES: Record<string, string> = {
  kyc: "/organizations",
  kycpending: "/organizations",
  submitregistration: "/organizations",
  registration: "/organizations",
  noproduct: "/catalog",
  nolicense: "/licenses",
  rejectedorder: "/stamps/orders",
  stamporder: "/stamps/orders",
  nofacility: "/facilities",
};

function compactKey(key: string) {
  return key.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

function attentionHrefForKey(key: string) {
  const compact = compactKey(key);
  return ATTENTION_ROUTES[compact] ?? ATTENTION_ROUTES[compact.replace(/_/g, "")];
}

function queueCount(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const count = Reflect.get(value, "count");
    if (typeof count === "number" && Number.isFinite(count)) return count;
  }
  return 0;
}

export function organizationAttentionItems(
  payload: AdminDashboardPayload | Record<string, unknown>,
): DashboardAttentionItem[] {
  const attention = payload.attention;
  if (!Array.isArray(attention)) return [];
  return attention.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const record = item as Record<string, unknown>;
    const key = String(record.key ?? record.code ?? record.type ?? "");
    const message = String(record.message ?? record.label ?? record.title ?? key);
    if (!key && !message) return [];
    const href =
      typeof record.href === "string"
        ? record.href
        : attentionHrefForKey(key || message);
    return [{ key: key || message, message, href }];
  });
}

export function taxDashboardQueues(payload: AdminDashboardPayload): DashboardQueueItem[] {
  const queues: DashboardQueueItem[] = [];
  for (const rawKey of TAX_DASHBOARD_QUEUE_KEYS) {
    const value = payload[rawKey];
    const route = QUEUE_ROUTES[rawKey];
    if (!route) continue;
    const count = queueCount(value);
    if (count <= 0) continue;
    queues.push({ key: rawKey, count, href: route.href, labelKey: route.labelKey });
  }
  return queues.sort((a, b) => b.count - a.count);
}

export function recentStampOrders(payload: AdminDashboardPayload | Record<string, unknown>) {
  const latest = payload.latestStampOrders ?? payload.stampOrders;
  return Array.isArray(latest) ? latest : [];
}

export function recentStampReturns(payload: AdminDashboardPayload) {
  const latest = payload.latestStampReturns ?? payload.stampReturns;
  return Array.isArray(latest) ? latest : [];
}
