import "server-only";
import { apiPage, apiRequest } from "@/lib/api/client";
import type { Paginated, SearchHit } from "@/lib/api/types";

export type UnifiedSearchFilters = {
  q: string;
  categories?: string;
  organizationId?: string;
  regionId?: string;
  zoneId?: string;
  woredaId?: string;
  page?: number;
  limit?: number;
};

export function unifiedSearch(token: string, filters: UnifiedSearchFilters) {
  return apiPage<SearchHit>("/search", { token, query: filters });
}

export function searchStamps(
  token: string,
  filters: { q: string; limit?: number; organizationId?: string },
) {
  return apiRequest<SearchHit[]>("/search/stamps", { token, query: filters });
}

export function searchOrganizations(
  token: string,
  filters: {
    q: string;
    limit?: number;
    regionId?: string;
    zoneId?: string;
    woredaId?: string;
  },
) {
  return apiRequest<SearchHit[]>("/search/organizations", { token, query: filters });
}

export type UnifiedSearchResult = Paginated<SearchHit>;
