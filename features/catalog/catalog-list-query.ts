import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";
import {
  parseProductListStatus,
  PRODUCT_VARIANT_LIST_STATUSES,
  type ProductListStatusValue,
} from "@/features/catalog/schemas";

export type ProductVariantListStatusValue =
  (typeof PRODUCT_VARIANT_LIST_STATUSES)[number];

export type CatalogListUrlQuery = {
  search?: string;
  status?: ProductListStatusValue;
  variantStatus?: ProductVariantListStatusValue;
  goodsCategoryId?: string;
  organizationId?: string;
  page: number;
  pageSize: number;
};

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

const VARIANT_STATUS_SET = new Set<string>(PRODUCT_VARIANT_LIST_STATUSES);

export function parseProductVariantListStatus(
  value?: string | null,
): ProductVariantListStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return VARIANT_STATUS_SET.has(status)
    ? (status as ProductVariantListStatusValue)
    : undefined;
}

export function parseCatalogListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): CatalogListUrlQuery {
  const pagination = parseListPagination(searchParams);
  const search = one(searchParams.q)?.trim() || undefined;
  const status = parseProductListStatus(one(searchParams.status));
  const variantStatus = parseProductVariantListStatus(
    one(searchParams.variantStatus),
  );
  const goodsCategoryId = one(searchParams.goodsCategoryId)?.trim() || undefined;
  const organizationId = one(searchParams.organizationId)?.trim() || undefined;

  return {
    search,
    status,
    variantStatus,
    goodsCategoryId,
    organizationId,
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE,
  };
}
