import {
  STAMP_LIST_STATUSES,
  STAMP_RETURN_LIST_STATUSES,
  parseStampListStatus,
  parseStampReturnListStatus,
} from "@/features/inventory/inventory-list";
import type { AdminDashboardPayload } from "@/lib/api/types";
import {
  STAMP_ORDER_LIST_STATUSES,
  parseStampOrderListStatus,
} from "@/lib/stamp-orders-list";

export const OVERVIEW_STAMP_DOMAINS = ["inventory", "orders", "returns"] as const;
export type OverviewStampDomain = (typeof OVERVIEW_STAMP_DOMAINS)[number];

/** Org-scoped overview: one total per domain (+ optional selected status). */
export const OVERVIEW_STAMP_ORG_MAX_JOBS = 4;
/** Max in-flight stamp count requests from the overview panel. */
export const OVERVIEW_STAMP_FETCH_CONCURRENCY = 3;

export type OverviewStampStatusCount = {
  status: string;
  count: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return null;
}

function countEntries(value: Record<string, unknown>): OverviewStampStatusCount[] | null {
  const items: OverviewStampStatusCount[] = [];
  for (const [status, raw] of Object.entries(value)) {
    const count = asNumber(raw);
    if (count === null) return null;
    items.push({ status, count: Math.max(0, count) });
  }
  return items.length ? items : null;
}

/** Map admin `stampInventory` (national by status) into overview rows — no list fan-out. */
export function overviewStampRowsFromAdminInventory(
  payload: AdminDashboardPayload,
): OverviewStampStatusCount[] {
  const inventory = payload.stampInventory;
  if (!isRecord(inventory)) return [];

  const direct = countEntries(inventory);
  if (direct) {
    return [...direct].sort((a, b) => b.count - a.count);
  }

  for (const key of ["byStatus", "status", "counts", "breakdown", "items"]) {
    const nested = inventory[key];
    if (isRecord(nested)) {
      const rows = countEntries(nested);
      if (rows) return [...rows].sort((a, b) => b.count - a.count);
    }
    if (Array.isArray(nested)) {
      const rows: OverviewStampStatusCount[] = [];
      for (const row of nested) {
        if (!isRecord(row)) continue;
        const status = row.status ?? row.name ?? row.code ?? row.label;
        const count = asNumber(row.count ?? row.value ?? row.total ?? row.quantity);
        if (typeof status !== "string" || count === null) continue;
        rows.push({ status, count: Math.max(0, count) });
      }
      if (rows.length) return rows.sort((a, b) => b.count - a.count);
    }
  }

  return [];
}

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

export function overviewStampOrgJobCount(hasSelectedStatus: boolean) {
  return OVERVIEW_STAMP_DOMAINS.length + (hasSelectedStatus ? 1 : 0);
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
