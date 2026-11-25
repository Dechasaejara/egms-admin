import type { PageInfo } from "@/lib/api/types";

export const DEFAULT_PAGE_SIZE = 10;
export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const;

export type ListPaginationParams = {
  page: number;
  pageSize: number;
};

function parsePositiveInt(value: string | undefined, fallback: number) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function parseListPagination(
  searchParams: Record<string, string | string[] | undefined> = {},
): ListPaginationParams {
  const page = parsePositiveInt(
    Array.isArray(searchParams.page) ? searchParams.page[0] : searchParams.page,
    1,
  );
  const rawSize = parsePositiveInt(
    Array.isArray(searchParams.pageSize)
      ? searchParams.pageSize[0]
      : searchParams.pageSize,
    DEFAULT_PAGE_SIZE,
  );
  const pageSize = (PAGE_SIZE_OPTIONS as readonly number[]).includes(rawSize)
    ? rawSize
    : DEFAULT_PAGE_SIZE;
  return { page, pageSize };
}

export function listPaginationQuery(
  page: number,
  pageSize: number,
): Record<string, string> {
  return { page: String(page), pageSize: String(pageSize) };
}

export function toServerPagination(
  pageInfo: PageInfo,
  requestedPageSize?: number,
  requestedPage?: number,
): {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
} {
  const page =
    requestedPage != null && requestedPage > 0
      ? requestedPage
      : pageInfo.currentPage;
  return {
    page,
    pageSize: requestedPageSize ?? pageInfo.pageSize,
    totalItems: pageInfo.totalItems,
    totalPages: Math.max(1, pageInfo.totalPages),
    hasNextPage: pageInfo.hasNextPage,
    hasPreviousPage: pageInfo.hasPreviousPage,
  };
}
