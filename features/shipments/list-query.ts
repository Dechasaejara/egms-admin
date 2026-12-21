import { SHIPMENTS_LIST_LIMIT_DEFAULT } from "@/features/shipments/schemas";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

export type ShipmentsListUrlQuery = {
  organizationId?: string;
  page: number;
  pageSize: number;
};

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseShipmentsListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): ShipmentsListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    organizationId: one(searchParams.organizationId)?.trim() || undefined,
    page: pagination.page,
    pageSize:
      pagination.pageSize || DEFAULT_PAGE_SIZE || SHIPMENTS_LIST_LIMIT_DEFAULT,
  };
}
