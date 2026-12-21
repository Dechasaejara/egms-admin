import "server-only";

import {
  getStamp,
  getStampByUid,
  getStampReturn,
  listStampReturnsPage,
  listStampsPage,
} from "@/lib/api/stamps";
import type { Paginated, Stamp, StampReturn } from "@/lib/api/types";
import {
  inventoryStampReturnSchema,
  inventoryStampSchema,
  listInventoryReturnsQuerySchema,
  listInventoryStampsQuerySchema,
  type ListInventoryReturnsQuery,
  type ListInventoryStampsQuery,
} from "@/features/inventory/schemas";

function logInventoryParseFailure(scope: string, error: unknown) {
  console.error(`Inventory ${scope} failed schema parse`, error);
}

function keepStamp(scope: string, stamp: Stamp): Stamp {
  const parsed = inventoryStampSchema.safeParse(stamp);
  if (!parsed.success) {
    logInventoryParseFailure(scope, parsed.error.flatten());
  }
  return stamp;
}

function keepReturn(scope: string, row: StampReturn): StampReturn {
  const parsed = inventoryStampReturnSchema.safeParse(row);
  if (!parsed.success) {
    logInventoryParseFailure(scope, parsed.error.flatten());
  }
  return row;
}

/**
 * Gateway list: GET `/organizations/{organizationId}/stamps`
 * (or GET `/stamp-batches/{batchId}/stamps`) with `page` + `limit`.
 * `pageSize` is the UI alias; the wire query uses `limit`.
 */
export async function listInventoryStampsForFeature(
  token: string,
  organizationId: string,
  filters: ListInventoryStampsQuery | Record<string, unknown> = {},
): Promise<Paginated<Stamp>> {
  const query = listInventoryStampsQuerySchema.parse(filters);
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

/**
 * Gateway list: GET `/organizations/{organizationId}/stamp-returns`
 * with `page` + `limit`.
 */
export async function listInventoryReturnsForFeature(
  token: string,
  organizationId: string,
  filters: ListInventoryReturnsQuery | Record<string, unknown> = {},
): Promise<Paginated<StampReturn>> {
  const query = listInventoryReturnsQuerySchema.parse(filters);
  const page = await listStampReturnsPage(token, organizationId, {
    status: query.status,
    page: query.page,
    pageSize: query.pageSize,
  });
  return {
    ...page,
    data: page.data.map((row) => keepReturn("return list row", row)),
  };
}

export async function getInventoryStampForFeature(
  token: string,
  id: string,
): Promise<Stamp> {
  const stamp = await getStamp(token, id);
  return keepStamp("stamp detail", stamp);
}

export async function getInventoryStampByUidForFeature(
  token: string,
  uid: string,
): Promise<Stamp> {
  const stamp = await getStampByUid(token, uid);
  return keepStamp("stamp detail by uid", stamp);
}

export async function getInventoryStampReturnForFeature(
  token: string,
  id: string,
): Promise<StampReturn> {
  const row = await getStampReturn(token, id);
  return keepReturn("return detail", row);
}

export {
  getStamp,
  getStampByUid,
  getStampReturn,
  listStampReturnsPage,
  listStampsPage,
};
