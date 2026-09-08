import "server-only";

import { cache } from "react";
import { apiRequest } from "@/lib/api/client";
import { getStamp, getStampOrder } from "@/lib/api/stamps";
import type { Stamp, StampBatch, StampOrder, StampOrderItem } from "@/lib/api/types";
import type { IssuableStampBatch } from "@/lib/platform-lists";
import { findItemIdForBatch, findStampOrderItem } from "@/lib/stamp-order";
import {
  batchesFromStampOrder,
  enrichStampBatchForMatching,
  normalizeStampBatch,
  stampOrderItemFromBatchPayload,
  type UidGenerationJobRef,
  uidJobsFromBatchPayload,
} from "@/lib/uid-batch";

export type StampHierarchyContext = {
  order: StampOrder;
  line?: StampOrderItem;
  itemId?: string;
  batch?: IssuableStampBatch;
  stamp?: Stamp;
  uidJobs?: UidGenerationJobRef[];
};

function enrichBatch(
  raw: StampBatch,
  order: StampOrder,
  line?: StampOrderItem,
): IssuableStampBatch {
  return enrichStampBatchForMatching(raw, order, line);
}

export const getStampHierarchy = cache(async function getStampHierarchy(
  token: string,
  focus: {
    orderId?: string;
    batchId?: string;
    stampId?: string;
  },
): Promise<StampHierarchyContext | null> {
  if (focus.stampId) {
    const stamp = await getStamp(token, focus.stampId);
    if (!stamp.batchId) return null;
    const nested = await getStampHierarchy(token, { batchId: stamp.batchId });
    if (!nested) return null;
    return { ...nested, stamp };
  }

  if (focus.batchId) {
    const raw = await apiRequest<unknown>(`/stamp-batches/${focus.batchId}`, { token });
    const stampBatch = normalizeStampBatch(raw);
    if (!stampBatch?.stampOrderId) return null;

    const order = await getStampOrder(token, stampBatch.stampOrderId);
    const embedded = batchesFromStampOrder(order).find((batch) => batch.id === stampBatch.id);
    const uidJobs = uidJobsFromBatchPayload(raw);

    let itemId = findItemIdForBatch(order, embedded ?? stampBatch);
    let line = itemId ? findStampOrderItem(order.items ?? [], itemId) : undefined;

    if (!line) {
      const embeddedLine = stampOrderItemFromBatchPayload(raw);
      if (embeddedLine) {
        line = embeddedLine;
        itemId = itemId ?? embeddedLine.id ?? stampBatch.stampOrderItemId;
      }
    }

    if (!itemId && stampBatch.stampOrderItemId) {
      itemId = stampBatch.stampOrderItemId;
    }

    const batch = enrichBatch(embedded ?? stampBatch, order, line);

    return { order, batch, itemId, line, uidJobs };
  }

  if (focus.orderId) {
    return { order: await getStampOrder(token, focus.orderId) };
  }

  return null;
});
