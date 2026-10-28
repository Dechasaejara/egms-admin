import "server-only";

import { apiRequest, ApiError } from "@/lib/api/client";
import { getStampOrder } from "@/lib/api/stamps";
import { getUidBatch } from "@/lib/api/uid";
import { stampBatchPath, stampJobPath, stampOrderPath } from "@/lib/stamp-nav";
import { normalizeStampBatch } from "@/lib/uid-batch";

async function ignore404<T>(fn: () => Promise<T>): Promise<T | null> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/** When `/stamps/orders/{id}` misses, the UUID may be a batch or UID job id. */
export async function alternatePathForStampOrderId(
  token: string,
  id: string,
): Promise<string | null> {
  const batchRaw = await ignore404(() =>
    apiRequest<unknown>(`/stamp-batches/${id}`, { token }),
  );
  if (batchRaw && normalizeStampBatch(batchRaw)) {
    return stampBatchPath(id);
  }

  const uidJob = await ignore404(() => getUidBatch(token, id));
  if (uidJob) {
    return stampJobPath(id);
  }

  return null;
}

/** When `/stamps/batches/{id}` misses, the UUID may be an order or UID job id. */
export async function alternatePathForStampBatchId(
  token: string,
  id: string,
): Promise<string | null> {
  const order = await ignore404(() => getStampOrder(token, id));
  if (order) {
    return stampOrderPath(id);
  }

  const uidJob = await ignore404(() => getUidBatch(token, id));
  if (uidJob) {
    return stampJobPath(id);
  }

  return null;
}
