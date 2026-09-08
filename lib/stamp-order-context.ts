import "server-only";

import type { StampOrder, StampOrderItem } from "@/lib/api/types";
import type { IssuableStampBatch } from "@/lib/platform-lists";
import { getStampHierarchy } from "@/lib/stamp-hierarchy";

export type StampBatchContext = {
  batch: IssuableStampBatch;
  order?: StampOrder;
  itemId?: string;
  line?: StampOrderItem;
};

export async function loadStampBatchContext(
  token: string,
  stampBatchId: string,
): Promise<StampBatchContext> {
  const hierarchy = await getStampHierarchy(token, { batchId: stampBatchId });
  if (!hierarchy?.batch) {
    const { getStampBatch } = await import("@/lib/api/stamps");
    return { batch: await getStampBatch(token, stampBatchId) };
  }
  return {
    batch: hierarchy.batch,
    order: hierarchy.order,
    itemId: hierarchy.itemId,
    line: hierarchy.line,
  };
}
