import "server-only";

import { apiPage } from "@/lib/api/client";
import { getBroadcast, getBroadcastOptions } from "@/lib/api/platform";
import type { Broadcast, BroadcastOptions, Paginated } from "@/lib/api/types";
import {
  broadcastSchema,
  listBroadcastsQuerySchema,
  type ListBroadcastsQuery,
} from "@/features/broadcasts/schemas";

function logBroadcastParseFailure(scope: string, error: unknown) {
  console.error(`Broadcast ${scope} failed schema parse`, error);
}

function keepBroadcast(scope: string, row: Broadcast): Broadcast {
  const parsed = broadcastSchema.safeParse(row);
  if (!parsed.success) {
    logBroadcastParseFailure(scope, parsed.error.flatten());
  }
  return {
    ...row,
    maintenanceWindowId: row.maintenanceWindowId ?? row.changeoverWindowId ?? null,
  };
}

function applyRequestedPage<T>(
  page: Paginated<T>,
  requestedPage: number,
  limit: number,
): Paginated<T> {
  const unpaged =
    page.data.length === page.pageInfo.totalItems &&
    page.data.length === page.pageInfo.pageSize &&
    (page.data.length > limit || requestedPage > 1);
  if (!unpaged) return page;
  const totalItems = page.data.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / limit) || 1);
  const currentPage = Math.min(Math.max(requestedPage, 1), totalPages);
  const start = (currentPage - 1) * limit;
  return {
    data: page.data.slice(start, start + limit),
    pageInfo: {
      currentPage,
      pageSize: limit,
      totalPages,
      totalItems,
      hasNextPage: currentPage < totalPages,
      hasPreviousPage: currentPage > 1,
    },
  };
}

export async function listBroadcastsForFeature(
  token: string,
  filters: ListBroadcastsQuery | Record<string, unknown> = {},
): Promise<Paginated<Broadcast>> {
  const query = listBroadcastsQuerySchema.parse(filters);
  const page = await apiPage<Broadcast>("/broadcasts", {
    token,
    query: {
      status: query.status,
      page: query.page,
      limit: query.pageSize,
    },
  });
  const paged = applyRequestedPage(page, query.page, query.pageSize);
  return {
    ...paged,
    data: paged.data.map((row) => keepBroadcast("list row", row)),
  };
}

export async function getBroadcastForFeature(
  token: string,
  id: string,
): Promise<Broadcast> {
  const row = await getBroadcast(token, id);
  return keepBroadcast("detail", row);
}

export async function getBroadcastOptionsForFeature(
  token: string,
): Promise<BroadcastOptions> {
  return getBroadcastOptions(token);
}

export {
  getBroadcast,
  getBroadcastOptions,
  listBroadcasts,
} from "@/lib/api/platform";
