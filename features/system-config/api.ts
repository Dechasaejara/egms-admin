import "server-only";

import { apiPage } from "@/lib/api/client";
import { getSystemConfig, listConfigRevisions } from "@/lib/api/admin";
import type { ConfigRevision, Paginated, SystemConfig } from "@/lib/api/types";
import {
  configRevisionSchema,
  listSystemConfigQuerySchema,
  systemConfigSchema,
  type ListSystemConfigQuery,
} from "@/features/system-config/schemas";

function logSystemConfigParseFailure(scope: string, error: unknown) {
  console.error(`System config ${scope} failed schema parse`, error);
}

function keepSystemConfig(scope: string, config: SystemConfig): SystemConfig {
  const parsed = systemConfigSchema.safeParse(config);
  if (!parsed.success) {
    logSystemConfigParseFailure(scope, parsed.error.flatten());
  }
  return config;
}

function keepConfigRevision(
  scope: string,
  revision: ConfigRevision,
): ConfigRevision {
  const parsed = configRevisionSchema.safeParse(revision);
  if (!parsed.success) {
    logSystemConfigParseFailure(scope, parsed.error.flatten());
  }
  return revision;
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

export async function listSystemConfigForFeature(
  token: string,
  filters: ListSystemConfigQuery | Record<string, unknown> = {},
): Promise<Paginated<SystemConfig>> {
  const query = listSystemConfigQuerySchema.parse(filters);
  const page = await apiPage<SystemConfig>("/admin/system-config", {
    token,
    query: {
      page: query.page,
      limit: query.pageSize,
    },
  });
  const paged = applyRequestedPage(page, query.page, query.pageSize);
  return {
    ...paged,
    data: paged.data.map((row) => keepSystemConfig("list row", row)),
  };
}

export async function getSystemConfigForFeature(
  token: string,
  key: string,
): Promise<SystemConfig> {
  const row = await getSystemConfig(token, key);
  return keepSystemConfig("detail", row);
}

export async function listConfigRevisionsForFeature(
  token: string,
  key: string,
): Promise<ConfigRevision[]> {
  const rows = await listConfigRevisions(token, key);
  return rows.map((row) => keepConfigRevision("revision row", row));
}

export {
  getSystemConfig,
  listConfigRevisions,
  listSystemConfig,
} from "@/lib/api/admin";
