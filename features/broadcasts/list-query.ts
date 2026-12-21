import {
  BROADCAST_LIST_LIMIT_DEFAULT,
  BROADCAST_STATUSES,
  type BroadcastStatusValue,
} from "@/features/broadcasts/schemas";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";
import { statusLabel, type Locale } from "@/lib/i18n";

export type BroadcastsListUrlQuery = {
  status?: BroadcastStatusValue;
  page: number;
  pageSize: number;
};

const STATUS_SET = new Set<string>(BROADCAST_STATUSES);

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseBroadcastStatus(
  value?: string | null,
): BroadcastStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return STATUS_SET.has(status) ? (status as BroadcastStatusValue) : undefined;
}

export function broadcastStatusFacetOptions(locale: Locale) {
  return BROADCAST_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
  }));
}

export function parseBroadcastsListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): BroadcastsListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    status: parseBroadcastStatus(one(searchParams.status)),
    page: pagination.page,
    pageSize:
      pagination.pageSize || DEFAULT_PAGE_SIZE || BROADCAST_LIST_LIMIT_DEFAULT,
  };
}
