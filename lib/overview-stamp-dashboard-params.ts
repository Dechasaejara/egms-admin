import {
  STAMP_LIST_STATUSES,
  STAMP_RETURN_LIST_STATUSES,
  parseStampListStatus,
  parseStampReturnListStatus,
} from "@/lib/inventory-list";
import {
  STAMP_ORDER_LIST_STATUSES,
  parseStampOrderListStatus,
} from "@/lib/stamp-orders-list";

export const OVERVIEW_STAMP_DOMAINS = ["inventory", "orders", "returns"] as const;
export type OverviewStampDomain = (typeof OVERVIEW_STAMP_DOMAINS)[number];

/** Keep all-org fan-out small — gateway throttles unbounded Promise.all storms. */
export const OVERVIEW_STAMP_ALL_ORGS_CAP = 20;
/** Max in-flight stamp count requests from the overview panel. */
export const OVERVIEW_STAMP_FETCH_CONCURRENCY = 3;

export type OverviewStampStatusCount = {
  status: string;
  count: number;
};

export function parseOverviewStampDomain(
  value?: string | null,
): OverviewStampDomain {
  const raw = value?.trim().toLowerCase();
  if (raw === "orders" || raw === "returns") return raw;
  return "inventory";
}

export function parseOverviewStampStatus(
  domain: OverviewStampDomain,
  value?: string | null,
): string | undefined {
  if (domain === "orders") return parseStampOrderListStatus(value);
  if (domain === "returns") return parseStampReturnListStatus(value);
  return parseStampListStatus(value);
}

export function overviewStampStatuses(domain: OverviewStampDomain): readonly string[] {
  if (domain === "orders") return STAMP_ORDER_LIST_STATUSES;
  if (domain === "returns") return STAMP_RETURN_LIST_STATUSES;
  return STAMP_LIST_STATUSES;
}

export function overviewStampShare(count: number, domainTotal: number) {
  const denominator = domainTotal || 1;
  return Math.round((count / denominator) * 1000) / 10;
}

export function overviewStampListHref(input: {
  organizationId: string;
  domain: OverviewStampDomain;
  status?: string;
}) {
  const params = new URLSearchParams();
  params.set("organizationId", input.organizationId);
  if (input.status) params.set("status", input.status);
  if (input.domain === "orders") {
    return `/stamps/orders?${params.toString()}`;
  }
  if (input.domain === "returns") {
    params.set("view", "returns");
    return `/inventory?${params.toString()}`;
  }
  return `/inventory?${params.toString()}`;
}
