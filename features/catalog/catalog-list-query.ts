import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";
import {
  parseProductListStatus,
  type ProductListStatusValue,
} from "@/features/catalog/schemas";

export type CatalogListUrlQuery = {
  search?: string;
  status?: ProductListStatusValue;
  goodsCategoryId?: string;
  organizationId?: string;
  page: number;
  pageSize: number;
};

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseCatalogListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): CatalogListUrlQuery {
  const pagination = parseListPagination(searchParams);
  const search = one(searchParams.q)?.trim() || undefined;
  const status = parseProductListStatus(one(searchParams.status));
  const goodsCategoryId = one(searchParams.goodsCategoryId)?.trim() || undefined;
  const organizationId = one(searchParams.organizationId)?.trim() || undefined;

  return {
    search,
    status,
    goodsCategoryId,
    organizationId,
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE,
  };
}
