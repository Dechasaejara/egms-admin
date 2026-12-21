import "server-only";
import { randomUUID } from "crypto";
import { cache } from "react";
import { apiListAll, apiPage, apiRequest, asReasonBody } from "@/lib/api/client";
import type {
  Stamp,
  StampBatch,
  StampOrder,
  StampReturn,
  StampReturnReasonCode,
} from "@/lib/api/types";
import { collectIssuableBatches } from "@/lib/uid-policy";
import {
  normalizeStampBatch,
  normalizeStampBatchGeneration,
  uidJobsFromBatchPayload,
  type StampBatchGenerationProgress,
  type StampBatchIssueState,
} from "@/lib/uid-batch";

export type CreateStampOrderInput = {
  organizationId: string;
  facilityId?: string;
  portId?: string;
  requestedDeliveryDate?: string;
  notes?: string;
  items: {
    productId: string;
    markingTypeId: string;
    requestedQty: number;
    productionLineId?: string;
    productVariantId?: string;
  }[];
};

const NO_ORDER_FILTERS: { status?: string } = {};

export function listStampOrders(
  token: string,
  organizationId: string,
  filters: { status?: string } = NO_ORDER_FILTERS,
) {
  return listStampOrdersCached(
    token,
    organizationId,
    filters.status ?? "",
  );
}

const listStampOrdersCached = cache(
  async (token: string, organizationId: string, status: string) =>
    apiListAll<StampOrder>(
      `/organizations/${organizationId}/stamp-orders`,
      {
        token,
        query: { status: status || undefined },
      },
      { maxPages: 25, pageSize: 50 },
    ),
);

export type StampOrderListFilters = {
  status?: string;
  page?: number;
  pageSize?: number;
};

export function listStampOrdersPage(
  token: string,
  organizationId: string,
  filters: StampOrderListFilters = {},
) {
  const { page, pageSize, ...rest } = filters;
  return apiPage<StampOrder>(`/organizations/${organizationId}/stamp-orders`, {
    token,
    query: {
      ...rest,
      page,
      pageSize,
      limit: pageSize,
    },
  });
}

export type StampBatchListFilters = {
  status?: string;
  stampOrderId?: string;
  page?: number;
  pageSize?: number;
};

export function listStampBatchesPage(
  token: string,
  organizationId: string,
  filters: StampBatchListFilters = {},
) {
  const { page, pageSize, ...rest } = filters;
  return apiPage<StampBatch>(`/organizations/${organizationId}/stamp-batches`, {
    token,
    query: {
      ...rest,
      page,
      pageSize,
      limit: pageSize,
    },
  });
}

export async function listIssuableStampBatches(
  token: string,
  organizationId: string,
) {
  const orders = await listStampOrders(token, organizationId, {
    status: "APPROVED",
  });
  const detailed = await Promise.all(
    orders.map(async (order) => {
      if (
        order.batches?.length ||
        order.items?.some((item) => item.batches?.length)
      ) {
        return order;
      }
      return getStampOrder(token, order.id);
    }),
  );
  return collectIssuableBatches(detailed);
}

export const getStampOrder = cache(async function getStampOrder(
  token: string,
  id: string,
) {
  return apiRequest<StampOrder>(`/stamp-orders/${id}`, { token });
});

export function createStampOrder(token: string, input: CreateStampOrderInput) {
  return apiRequest<StampOrder>("/stamp-orders", {
    method: "POST",
    token,
    body: input,
  });
}

export function submitStampOrder(token: string, id: string) {
  return apiRequest<StampOrder>(`/stamp-orders/${id}/submit`, {
    method: "POST",
    token,
  });
}

export function cancelStampOrder(token: string, id: string, reason?: string) {
  return apiRequest<StampOrder>(`/stamp-orders/${id}/cancel`, {
    method: "POST",
    token,
    body: asReasonBody(reason),
  });
}

export function reviewStampOrder(token: string, id: string, reason?: string) {
  return apiRequest<StampOrder>(`/stamp-orders/${id}/review`, {
    method: "POST",
    token,
    body: asReasonBody(reason),
  });
}

export function approveStampOrder(token: string, id: string, reason?: string) {
  return apiRequest<StampOrder>(`/stamp-orders/${id}/approve`, {
    method: "POST",
    token,
    body: asReasonBody(reason),
  });
}

export function rejectStampOrder(token: string, id: string, reason?: string) {
  return apiRequest<StampOrder>(`/stamp-orders/${id}/reject`, {
    method: "POST",
    token,
    body: asReasonBody(reason),
  });
}

export type StampListFilters = {
  status?: string;
  batchId?: string;
  page?: number;
  pageSize?: number;
};

/**
 * OpenAPI: `GET /stamp-batches/{id}/stamps` — batch-scoped inventory.
 * Org list `GET /organizations/{id}/stamps` has no `batchId` query param.
 */
export function listStampBatchStampsPage(
  token: string,
  batchId: string,
  filters: Omit<StampListFilters, "batchId"> = {},
) {
  const { page, pageSize, status } = filters;
  return apiPage<Stamp>(`/stamp-batches/${batchId}/stamps`, {
    token,
    query: {
      status: status || undefined,
      page,
      pageSize,
      limit: pageSize,
    },
  });
}

export function listStampsPage(
  token: string,
  organizationId: string,
  filters: StampListFilters = {},
) {
  const { page, pageSize, batchId, status } = filters;
  if (batchId) {
    return listStampBatchStampsPage(token, batchId, { page, pageSize, status });
  }
  return apiPage<Stamp>(`/organizations/${organizationId}/stamps`, {
    token,
    query: {
      status: status || undefined,
      page,
      pageSize,
      limit: pageSize,
    },
  });
}

export function listStampsAll(
  token: string,
  organizationId: string,
  filters: Omit<StampListFilters, "page" | "pageSize"> = {},
) {
  const { batchId, status } = filters;
  if (batchId) {
    return apiListAll<Stamp>(
      `/stamp-batches/${batchId}/stamps`,
      {
        token,
        query: { status: status || undefined },
      },
      { maxPages: 25, pageSize: 50 },
    );
  }
  return apiListAll<Stamp>(
    `/organizations/${organizationId}/stamps`,
    {
      token,
      query: { status: status || undefined },
    },
    { maxPages: 25, pageSize: 50 },
  );
}

export function listStamps(
  token: string,
  organizationId: string,
  filters: Omit<StampListFilters, "page" | "pageSize"> = {},
) {
  return listStampsAll(token, organizationId, filters);
}

export async function readStampBatchIssueState(
  token: string,
  id: string,
): Promise<StampBatchIssueState | null> {
  const raw = await apiRequest<unknown>(`/stamp-batches/${id}`, { token });
  const batch = normalizeStampBatch(raw);
  if (!batch) return null;
  return {
    issued: batch.issuedQuantity ?? 0,
    jobs: uidJobsFromBatchPayload(raw).length,
  };
}

export const getStampBatch = cache(async function getStampBatch(token: string, id: string) {
  const raw = await apiRequest<unknown>(`/stamp-batches/${id}`, { token });
  const batch = normalizeStampBatch(raw);
  if (!batch) {
    throw new Error(`Invalid stamp batch payload for ${id}`);
  }
  return batch;
});

/** Chunked UID issue progress — wave 5 `GET /admin/stamp-batches/:id/generation`. */
export async function getStampBatchGeneration(
  token: string,
  stampBatchId: string,
): Promise<StampBatchGenerationProgress | null> {
  const raw = await apiRequest<unknown>(`/admin/stamp-batches/${stampBatchId}/generation`, {
    token,
  });
  return normalizeStampBatchGeneration(raw);
}

export function getStampByUid(token: string, uid: string) {
  return apiRequest<Stamp>(`/stamps/uid/${encodeURIComponent(uid)}`, { token });
}

export function affixStamps(token: string, stampIds: string[], reason?: string) {
  return transitionStamps("/stamps/affix", token, stampIds, reason);
}

export function activateStamps(
  token: string,
  stampIds: string[],
  reason?: string,
) {
  return transitionStamps("/stamps/activate", token, stampIds, reason);
}

function transitionStamps(
  path: string,
  token: string,
  stampIds: string[],
  reason?: string,
) {
  return apiRequest<unknown>(path, {
    method: "POST",
    token,
    body: { stampIds, ...(reason ? { reason } : {}) },
    idempotencyKey: randomUUID(),
  });
}

export function allocateStamps(
  token: string,
  stampIds: string[],
  reason?: string,
) {
  return transitionStamps("/stamps/allocate", token, stampIds, reason);
}

export function deliverStamps(
  token: string,
  stampIds: string[],
  reason?: string,
) {
  return transitionStamps("/stamps/deliver", token, stampIds, reason);
}

export function markStampsInMarket(
  token: string,
  stampIds: string[],
  reason?: string,
) {
  return transitionStamps("/stamps/in-market", token, stampIds, reason);
}

export function destroyStamps(
  token: string,
  stampIds: string[],
  reason?: string,
) {
  return transitionStamps("/stamps/destroy", token, stampIds, reason);
}

export function revokeStamps(
  token: string,
  stampIds: string[],
  reason?: string,
) {
  return transitionStamps("/stamps/revoke", token, stampIds, reason);
}

export function cancelStamps(
  token: string,
  stampIds: string[],
  reason?: string,
) {
  return transitionStamps("/stamps/cancel", token, stampIds, reason);
}

export function quarantineStamps(
  token: string,
  stampIds: string[],
  reason?: string,
) {
  return transitionStamps("/stamps/quarantine", token, stampIds, reason);
}

export function releaseQuarantineStamps(
  token: string,
  stampIds: string[],
  reason?: string,
) {
  return transitionStamps("/stamps/release-quarantine", token, stampIds, reason);
}

export function recallStamps(
  token: string,
  stampIds: string[],
  reason?: string,
) {
  return transitionStamps("/stamps/recall", token, stampIds, reason);
}

export function seizeStamps(
  token: string,
  stampIds: string[],
  reason?: string,
) {
  return transitionStamps("/stamps/seize", token, stampIds, reason);
}

export function getStamp(token: string, id: string) {
  return apiRequest<Stamp>(`/stamps/${id}`, { token });
}

export type StampReturnListFilters = {
  status?: string;
  page?: number;
  pageSize?: number;
};

export function listStampReturns(
  token: string,
  organizationId: string,
  filters: Omit<StampReturnListFilters, "page" | "pageSize"> = {},
) {
  return apiListAll<StampReturn>(
    `/organizations/${organizationId}/stamp-returns`,
    { token, query: filters },
    { maxPages: 25, pageSize: 50 },
  );
}

export function listStampReturnsPage(
  token: string,
  organizationId: string,
  filters: StampReturnListFilters = {},
) {
  const { page, pageSize, ...rest } = filters;
  return apiPage<StampReturn>(`/organizations/${organizationId}/stamp-returns`, {
    token,
    query: {
      ...rest,
      page,
      pageSize,
      limit: pageSize,
    },
  });
}

export function createStampReturn(
  token: string,
  input: {
    stampIds: string[];
    organizationId: string;
    facilityId?: string;
    reason: string;
    reasonCode: StampReturnReasonCode;
  },
) {
  return apiRequest<StampReturn>("/stamp-returns", {
    method: "POST",
    token,
    body: input,
  });
}

export function getStampReturn(token: string, id: string) {
  return apiRequest<StampReturn>(`/stamp-returns/${id}`, { token });
}

export function cancelStampReturn(token: string, id: string, reason?: string) {
  return apiRequest<StampReturn>(`/stamp-returns/${id}/cancel`, {
    method: "POST",
    token,
    body: asReasonBody(reason),
  });
}

export function rejectStampReturn(token: string, id: string, reason: string) {
  return apiRequest<StampReturn>(`/stamp-returns/${id}/reject`, {
    method: "POST",
    token,
    body: { reason: reason.trim() },
  });
}

export function approveStampReturn(token: string, id: string, reason?: string) {
  return apiRequest<StampReturn>(`/stamp-returns/${id}/approve`, {
    method: "POST",
    token,
    body: asReasonBody(reason),
  });
}

export function receiveStampReturn(token: string, id: string, reason?: string) {
  return apiRequest<StampReturn>(`/stamp-returns/${id}/receive`, {
    method: "POST",
    token,
    body: asReasonBody(reason),
  });
}

export function verifyStampReturn(token: string, id: string, reason?: string) {
  return apiRequest<StampReturn>(`/stamp-returns/${id}/verify`, {
    method: "POST",
    token,
    body: asReasonBody(reason),
  });
}
