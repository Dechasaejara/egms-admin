"use server";

import {
  searchOrganizations,
  searchStamps,
  unifiedSearch,
  type UnifiedSearchFilters,
} from "@/lib/api/search";
import type { SearchHit } from "@/lib/api/types";
import { query, type QueryResult } from "@/lib/query";

function tooShort<T>(): QueryResult<T> {
  return { ok: true, data: [] as T };
}

export async function unifiedSearchAction(
  q: string,
  options: Omit<UnifiedSearchFilters, "q"> = {},
): Promise<QueryResult<SearchHit[]>> {
  const trimmed = q.trim();
  if (trimmed.length < 2) return tooShort();

  const result = await query((token) =>
    unifiedSearch(token, { ...options, q: trimmed, limit: options.limit ?? 20 }),
  );
  if (!result.ok) return result;
  return { ok: true, data: result.data.data };
}

export async function searchStampsAction(
  q: string,
  options: { limit?: number; organizationId?: string } = {},
): Promise<QueryResult<SearchHit[]>> {
  const trimmed = q.trim();
  if (trimmed.length < 2) return tooShort();

  return query((token) =>
    searchStamps(token, { ...options, q: trimmed, limit: options.limit ?? 20 }),
  );
}

export async function searchOrganizationsAction(
  q: string,
  options: {
    limit?: number;
    regionId?: string;
    zoneId?: string;
    woredaId?: string;
  } = {},
): Promise<QueryResult<SearchHit[]>> {
  const trimmed = q.trim();
  if (trimmed.length < 2) return tooShort();

  return query((token) =>
    searchOrganizations(token, { ...options, q: trimmed, limit: options.limit ?? 20 }),
  );
}
