import "server-only";

import { listStampsPage } from "@/lib/api/stamps";
import type { StampOrder } from "@/lib/api/types";
import type { ListPaginationParams } from "@/lib/list-pagination";
import { stampBatchIdsFromOrder } from "@/lib/stamp-order";

export function resolveOrderStampBatchId(
  order: StampOrder,
  requestedBatchId?: string,
): string | undefined {
  const batchIds = [...stampBatchIdsFromOrder(order)];
  if (!batchIds.length) return undefined;
  if (requestedBatchId && batchIds.includes(requestedBatchId)) {
    return requestedBatchId;
  }
  return batchIds[0];
}

/** One gateway page of stamps for a single order batch (no multi-page drain). */
export function listStampsPageForOrderBatch(
  token: string,
  organizationId: string,
  batchId: string,
  pagination: ListPaginationParams,
) {
  return listStampsPage(token, organizationId, {
    batchId,
    page: pagination.page,
    pageSize: pagination.pageSize,
  });
}