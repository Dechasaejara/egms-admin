import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";
import { statusLabel, type Locale } from "@/lib/i18n";
import {
  parseStampReconciliationListStatus,
  STAMP_RECONCILIATION_STATUSES,
  type StampReconciliationStatusValue,
} from "@/features/stamp-reconciliations/schemas";

export type StampReconciliationsListUrlQuery = {
  organizationId?: string;
  status?: StampReconciliationStatusValue;
  page: number;
  pageSize: number;
};

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function stampReconciliationStatusFacetOptions(locale: Locale) {
  return STAMP_RECONCILIATION_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
  }));
}

export function parseStampReconciliationsListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): StampReconciliationsListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    organizationId: one(searchParams.organizationId)?.trim() || undefined,
    status: parseStampReconciliationListStatus(one(searchParams.status)),
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE,
  };
}
