import "server-only";

import { apiPage } from "@/lib/api/client";
import { listFeatureFlags } from "@/lib/api/admin";
import type { FeatureFlag, Paginated } from "@/lib/api/types";
import {
  featureFlagSchema,
  listFeatureFlagsQuerySchema,
  type ListFeatureFlagsQuery,
} from "@/features/feature-flags/schemas";

function logFeatureFlagParseFailure(scope: string, error: unknown) {
  console.error(`Feature flag ${scope} failed schema parse`, error);
}

function keepFeatureFlag(scope: string, flag: FeatureFlag): FeatureFlag {
  const parsed = featureFlagSchema.safeParse(flag);
  if (!parsed.success) {
    logFeatureFlagParseFailure(scope, parsed.error.flatten());
  }
  return flag;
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

export async function listFeatureFlagsForFeature(
  token: string,
  filters: ListFeatureFlagsQuery | Record<string, unknown> = {},
): Promise<Paginated<FeatureFlag>> {
  const query = listFeatureFlagsQuerySchema.parse(filters);
  const page = await apiPage<FeatureFlag>("/admin/feature-flags", {
    token,
    query: {
      page: query.page,
      limit: query.pageSize,
    },
  });
  const paged = applyRequestedPage(page, query.page, query.pageSize);
  return {
    ...paged,
    data: paged.data
      .filter((flag) => flag.id)
      .map((row) => keepFeatureFlag("list row", row)),
  };
}

export async function listFeatureFlagsLookupForFeature(
  token: string,
): Promise<FeatureFlag[]> {
  const rows = await listFeatureFlags(token);
  return rows
    .filter((flag) => flag.id)
    .map((row) => keepFeatureFlag("lookup row", row));
}

export { listFeatureFlags } from "@/lib/api/admin";
