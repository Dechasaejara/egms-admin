import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";
import { statusLabel, type Locale } from "@/lib/i18n";
import {
  parseDotCodeQuery,
  parseStampBatchListStatus,
  parseStampOrderListStatus,
  STAMP_BATCH_LIST_DEFAULT_STATUS,
  STAMP_BATCH_LIST_STATUSES,
  type DotCodeQuery,
  type StampBatchListStatusValue,
  type StampOrderListStatusValue,
} from "@/features/stamps/schemas";

export type StampOrdersListUrlQuery = {
  organizationId?: string;
  status?: StampOrderListStatusValue;
  page: number;
  pageSize: number;
};

export type StampBatchesListUrlQuery = {
  organizationId?: string;
  status: StampBatchListStatusValue;
  page: number;
  pageSize: number;
};

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseStampOrdersListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): StampOrdersListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    organizationId: one(searchParams.organizationId)?.trim() || undefined,
    status: parseStampOrderListStatus(one(searchParams.status)),
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE,
  };
}

export function stampBatchStatusFacetOptions(locale: Locale) {
  return STAMP_BATCH_LIST_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
  }));
}

export function parseStampBatchesListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): StampBatchesListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    organizationId: one(searchParams.organizationId)?.trim() || undefined,
    status:
      parseStampBatchListStatus(one(searchParams.status)) ??
      STAMP_BATCH_LIST_DEFAULT_STATUS,
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE,
  };
}

export function parseDotCodeUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): DotCodeQuery {
  return parseDotCodeQuery({
    stamp: one(searchParams.stamp),
    job: one(searchParams.job),
    markPage: one(searchParams.markPage),
  });
}

export function parseStampOrderDetailUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
) {
  const pagination = parseListPagination(searchParams);
  return {
    pagination,
    stampBatchId: one(searchParams.stampBatchId)?.trim() || undefined,
  };
}
