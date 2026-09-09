import type { Stamp, StampBatch, StampOrder, StampOrderItem } from "@/lib/api/types";
import { localizedLabel } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { stampBatchPath, stampOrderPath } from "@/lib/stamp-nav";
import { batchesFromStampOrder } from "@/lib/uid-batch";

export function stampOrderItemId(item: StampOrderItem, index: number) {
  return item.id ?? `idx-${index}`;
}

export function findStampOrderItem(items: StampOrderItem[], itemId: string) {
  const direct = items.find((item) => item.id === itemId);
  if (direct) return direct;

  const match = /^idx-(\d+)$/.exec(itemId);
  if (!match) return undefined;

  const index = Number(match[1]);
  return items[index];
}

export function findStampOrderItemIndex(items: StampOrderItem[], itemId: string) {
  const directIndex = items.findIndex((item) => item.id === itemId);
  if (directIndex >= 0) return directIndex;

  const match = /^idx-(\d+)$/.exec(itemId);
  if (!match) return -1;

  const index = Number(match[1]);
  return index >= 0 && index < items.length ? index : -1;
}

export function findItemIdForBatch(order: StampOrder, batch: StampBatch) {
  const items = order.items ?? [];
  if (batch.stampOrderItemId) {
    const index = items.findIndex((item) => item.id === batch.stampOrderItemId);
    if (index >= 0) return stampOrderItemId(items[index]!, index);
    return batch.stampOrderItemId;
  }
  const index = items.findIndex(
    (item) =>
      item.productId === batch.productId && item.markingTypeId === batch.markingTypeId,
  );
  if (index >= 0) return stampOrderItemId(items[index]!, index);
  for (const item of items) {
    if (item.batches?.some((entry) => entry.id === batch.id)) {
      const itemIndex = items.indexOf(item);
      return stampOrderItemId(item, itemIndex);
    }
  }
  return undefined;
}

export function findStampOrderLineForBatch(
  order: Pick<StampOrder, "items">,
  batch: StampBatch,
) {
  const items = order.items ?? [];
  if (batch.stampOrderItemId) {
    const direct = items.find((item) => item.id === batch.stampOrderItemId);
    if (direct) return direct;
  }
  for (const item of items) {
    if (item.batches?.some((entry) => entry.id === batch.id)) return item;
  }
  const itemId = findItemIdForBatch({ items } as StampOrder, batch);
  if (!itemId) return undefined;
  return findStampOrderItem(items, itemId);
}

export function stampOrderItemLabel(locale: Locale, line: StampOrderItem) {
  return localizedLabel(
    locale,
    line.product?.nameEn,
    line.product?.nameAm,
    t(locale, "stamps.line"),
  );
}

/** @deprecated Use stampHierarchyCrumbs from lib/stamp-nav */
export function stampOrderBreadcrumbLabels(
  locale: Locale,
  order: Pick<StampOrder, "id" | "orderNumber">,
  itemId?: string,
  line?: StampOrderItem,
  batch?: Pick<StampBatch, "id" | "batchNumber">,
) {
  const labels: Record<string, string> = {
    [order.id]: order.orderNumber ?? order.id.slice(0, 8),
  };
  if (itemId && line) {
    labels[itemId] = stampOrderItemLabel(locale, line);
  }
  if (batch) {
    labels[batch.id] = batch.batchNumber ?? batch.id.slice(0, 8);
  }
  return labels;
}

export function stampOrderItemPath(orderId: string, _itemId?: string) {
  return stampOrderPath(orderId);
}

export function stampOrderBatchPath(_orderId: string, _itemId: string, batchId: string) {
  return stampBatchPath(batchId);
}

export function stampBatchListHref(batch: {
  id: string;
  stampOrderId?: string;
}) {
  return stampBatchPath(batch.id);
}

export function batchesForStampOrderItem(order: StampOrder, itemId: string) {
  const items = order.items ?? [];
  const index = findStampOrderItemIndex(items, itemId);
  const line = findStampOrderItem(items, itemId);
  if (!line || index < 0) return [];

  return batchesFromOrderMatchingItem(order, line);
}

function batchesFromOrderMatchingItem(order: StampOrder, line: StampOrderItem) {
  return batchesFromStampOrder(order).filter((batch) => {
    if (line.id && batch.stampOrderItemId) {
      return batch.stampOrderItemId === line.id;
    }
    return batch.productId === line.productId && batch.markingTypeId === line.markingTypeId;
  });
}

export function stampBatchIdsFromOrder(order: StampOrder) {
  return new Set(batchesFromStampOrder(order).map((batch) => batch.id));
}

export function filterStampsForOrder(stamps: Stamp[], order: StampOrder) {
  const batchIds = stampBatchIdsFromOrder(order);
  if (!batchIds.size) return [];
  return stamps.filter((stamp) => stamp.batchId && batchIds.has(stamp.batchId));
}
