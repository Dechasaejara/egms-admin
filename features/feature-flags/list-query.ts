import { FEATURE_FLAG_LIST_LIMIT_DEFAULT } from "@/features/feature-flags/schemas";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

export type FeatureFlagsListUrlQuery = {
  page: number;
  pageSize: number;
};

export function parseFeatureFlagsListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): FeatureFlagsListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    page: pagination.page,
    pageSize:
      pagination.pageSize || DEFAULT_PAGE_SIZE || FEATURE_FLAG_LIST_LIMIT_DEFAULT,
  };
}
