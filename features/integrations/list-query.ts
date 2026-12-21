import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

export type IntegrationsListUrlQuery = {
  page: number;
  pageSize: number;
};

export function parseIntegrationsListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): IntegrationsListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE,
  };
}
