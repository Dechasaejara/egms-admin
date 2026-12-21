import { SYSTEM_CONFIG_LIST_LIMIT_DEFAULT } from "@/features/system-config/schemas";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

export type SystemConfigListUrlQuery = {
  page: number;
  pageSize: number;
};

export function parseSystemConfigListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): SystemConfigListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    page: pagination.page,
    pageSize:
      pagination.pageSize || DEFAULT_PAGE_SIZE || SYSTEM_CONFIG_LIST_LIMIT_DEFAULT,
  };
}
