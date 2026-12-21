import "server-only";

import {
  createStampOrder,
  getStamp,
  getStampBatch,
  getStampBatchGeneration,
  getStampByUid,
  getStampOrder,
  getStampReturn,
  listStampBatchesPage,
  listStampOrdersPage,
  listStampReturnsPage,
  listStampsPage,
} from "@/lib/api/stamps";
import { getUidBatch } from "@/lib/api/uid";
import {
  getStampMark,
  listUidBatchMarksPage,
} from "@/lib/api/dotcode";
import { listStampBatchesPageScoped } from "@/lib/platform-lists";
import type {
  Paginated,
  Stamp,
  StampBatch,
  StampOrder,
  StampReturn,
  UidBatch,
} from "@/lib/api/types";
import type { IssuableStampBatch } from "@/lib/platform-lists";
import {
  createStampOrderInputSchema,
  listStampBatchesQuerySchema,
  listStampOrdersQuerySchema,
  listStampReturnsQuerySchema,
  listStampsQuerySchema,
  stampBatchSchema,
  stampOrderSchema,
  stampSchema,
  uidBatchSchema,
  type CreateStampOrderInputValue,
  type ListStampBatchesQuery,
  type ListStampOrdersQuery,
  type ListStampReturnsQuery,
  type ListStampsQuery,
} from "@/features/stamps/schemas";

function logStampParseFailure(scope: string, error: unknown) {
  console.error(`Stamp ${scope} failed schema parse`, error);
}

function keepOrder(scope: string, order: StampOrder): StampOrder {
  const parsed = stampOrderSchema.safeParse(order);
  if (!parsed.success) {
    logStampParseFailure(scope, parsed.error.flatten());
  }
  return order;
}

function keepBatch(scope: string, batch: StampBatch): StampBatch {
  const parsed = stampBatchSchema.safeParse(batch);
  if (!parsed.success) {
    logStampParseFailure(scope, parsed.error.flatten());
  }
  return batch;
}

function keepStamp(scope: string, stamp: Stamp): Stamp {
  const parsed = stampSchema.safeParse(stamp);
  if (!parsed.success) {
    logStampParseFailure(scope, parsed.error.flatten());
  }
  return stamp;
}

function keepUidBatch(scope: string, batch: UidBatch): UidBatch {
  const parsed = uidBatchSchema.safeParse(batch);
  if (!parsed.success) {
    logStampParseFailure(scope, parsed.error.flatten());
  }
  return batch;
}

/**
 * Gateway list: GET `/organizations/{organizationId}/stamp-orders`
 * with `page` + `limit`. `pageSize` is the UI alias; the wire query uses `limit`.
 */
export async function listStampOrdersForFeature(
  token: string,
  organizationId: string,
  filters: ListStampOrdersQuery | Record<string, unknown> = {},
): Promise<Paginated<StampOrder>> {
  const query = listStampOrdersQuerySchema.parse(filters);
  const page = await listStampOrdersPage(token, organizationId, {
    status: query.status,
    page: query.page,
    pageSize: query.pageSize,
  });
  return {
    ...page,
    data: page.data.map((row) => keepOrder("order list row", row)),
  };
}

/**
 * Live list uses `listStampBatchesPageScoped`, which calls
 * GET `/organizations/{organizationId}/stamp-batches` with `page` + `limit`
 * and falls back to approved-order batches when that route is missing.
 */
export async function listStampBatchesForFeature(
  token: string,
  organizationId: string,
  filters: ListStampBatchesQuery | Record<string, unknown> = {},
): Promise<Paginated<IssuableStampBatch>> {
  const query = listStampBatchesQuerySchema.parse(filters);
  const page = await listStampBatchesPageScoped(token, organizationId, {
    status: query.status,
    stampOrderId: query.stampOrderId,
    page: query.page,
    pageSize: query.pageSize,
  });
  return {
    ...page,
    data: page.data.map((row) => keepBatch("batch list row", row) as IssuableStampBatch),
  };
}

export async function listStampsForFeature(
  token: string,
  organizationId: string,
  filters: ListStampsQuery | Record<string, unknown> = {},
): Promise<Paginated<Stamp>> {
  const query = listStampsQuerySchema.parse(filters);
  const page = await listStampsPage(token, organizationId, {
    status: query.status,
    batchId: query.batchId,
    page: query.page,
    pageSize: query.pageSize,
  });
  return {
    ...page,
    data: page.data.map((row) => keepStamp("stamp list row", row)),
  };
}

export async function listStampReturnsForFeature(
  token: string,
  organizationId: string,
  filters: ListStampReturnsQuery | Record<string, unknown> = {},
): Promise<Paginated<StampReturn>> {
  const query = listStampReturnsQuerySchema.parse(filters);
  return listStampReturnsPage(token, organizationId, {
    status: query.status,
    page: query.page,
    pageSize: query.pageSize,
  });
}

export async function getStampOrderForFeature(
  token: string,
  id: string,
): Promise<StampOrder> {
  const order = await getStampOrder(token, id);
  return keepOrder("order detail", order);
}

export async function getStampBatchForFeature(
  token: string,
  id: string,
): Promise<StampBatch> {
  const batch = await getStampBatch(token, id);
  return keepBatch("batch detail", batch);
}

export async function getStampForFeature(token: string, id: string): Promise<Stamp> {
  const stamp = await getStamp(token, id);
  return keepStamp("stamp detail", stamp);
}

export async function getUidBatchForFeature(
  token: string,
  id: string,
): Promise<UidBatch> {
  const batch = await getUidBatch(token, id);
  return keepUidBatch("uid job detail", batch);
}

export function createStampOrderForFeature(
  token: string,
  input: CreateStampOrderInputValue,
) {
  return createStampOrder(token, createStampOrderInputSchema.parse(input));
}

export {
  createStampOrder,
  getStamp,
  getStampBatch,
  getStampBatchGeneration,
  getStampByUid,
  getStampMark,
  getStampOrder,
  getStampReturn,
  getUidBatch,
  listStampBatchesPage,
  listStampBatchesPageScoped,
  listStampOrdersPage,
  listStampReturnsPage,
  listStampsPage,
  listUidBatchMarksPage,
};
