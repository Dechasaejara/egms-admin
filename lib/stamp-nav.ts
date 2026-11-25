import type { StampBatch, StampOrder, StampOrderItem } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";
import { DEFAULT_PAGE_SIZE } from "@/lib/list-pagination";
import { stampOrderItemLabel } from "@/lib/stamp-order";

export type StampCrumb = {
  href?: string;
  label: string;
};

export const STAMP_ORDERS_LIST = "/stamps/orders";
export const STAMP_BATCHES_LIST = "/stamps/batches";

export function stampOrdersListPath() {
  return STAMP_ORDERS_LIST;
}

export function stampBatchesListPath() {
  return STAMP_BATCHES_LIST;
}

export type StampOrderPathQuery = {
  page?: number;
  pageSize?: number;
  stampBatchId?: string;
};

export function stampOrderPath(orderId: string, query?: StampOrderPathQuery) {
  const base = `${STAMP_ORDERS_LIST}/${orderId}`;
  if (!query) return base;
  const params = new URLSearchParams();
  if (query.stampBatchId) params.set("stampBatchId", query.stampBatchId);
  if (query.page != null && query.page > 1) params.set("page", String(query.page));
  if (query.pageSize != null && query.pageSize !== DEFAULT_PAGE_SIZE) {
    params.set("pageSize", String(query.pageSize));
  }
  const q = params.toString();
  return q ? `${base}?${q}` : base;
}

export function stampBatchPath(batchId: string) {
  return `${STAMP_BATCHES_LIST}/${batchId}`;
}

export function stampJobPath(jobId: string) {
  return `/stamps/jobs/${jobId}`;
}

/** @deprecated Line items are shown on the order hub, not separate routes. */
export function stampLinePath(orderId: string, _itemId: string) {
  return stampOrderPath(orderId);
}

export type StampHierarchyFocus = "order" | "batch" | "uidJob";

export function stampHierarchyCrumbs(
  locale: Locale,
  input: {
    order?: Pick<StampOrder, "id" | "orderNumber">;
    line?: StampOrderItem;
    batch?: Pick<StampBatch, "id" | "batchNumber">;
    focus: StampHierarchyFocus;
    uidJobLabel?: string;
  },
): StampCrumb[] {
  const crumbs: StampCrumb[] = [
    { href: stampOrdersListPath(), label: t(locale, "nav.stampOrders") },
  ];

  if (input.order) {
    const orderLabel = input.order.orderNumber ?? input.order.id.slice(0, 8);
    if (input.focus === "order") {
      crumbs.push({ label: orderLabel });
    } else {
      crumbs.push({ href: stampOrderPath(input.order.id), label: orderLabel });
    }
  }

  if (input.batch && input.focus !== "order") {
    const batchLabel = input.batch.batchNumber ?? input.batch.id.slice(0, 8);
    if (input.focus === "batch") {
      crumbs.push({ label: batchLabel });
    } else {
      crumbs.push({ href: stampBatchPath(input.batch.id), label: batchLabel });
    }
  }

  if (input.focus === "uidJob") {
    crumbs.push(
      input.batch
        ? { href: stampBatchPath(input.batch.id), label: input.batch.batchNumber ?? input.batch.id.slice(0, 8) }
        : { href: stampBatchesListPath(), label: t(locale, "nav.issueUids") },
    );
    if (input.uidJobLabel) {
      crumbs.push({ label: input.uidJobLabel });
    }
  }

  return crumbs;
}

export function stampLineLabel(locale: Locale, line?: StampOrderItem) {
  if (!line) return undefined;
  return stampOrderItemLabel(locale, line);
}
