import {
  INVENTORY_LIST_LIMIT_DEFAULT,
  STAMP_LIST_STATUSES,
  STAMP_RETURN_LIST_STATUSES,
  type InventoryListViewValue,
  type StampListStatusValue,
  type StampReturnListStatusValue,
} from "@/features/inventory/schemas";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

export type InventoryListUrlQuery = {
  organizationId?: string;
  batchId?: string;
  view: InventoryListViewValue;
  status?: StampListStatusValue | StampReturnListStatusValue;
  page: number;
  pageSize: number;
};

const STAMP_STATUS_SET = new Set<string>(STAMP_LIST_STATUSES);
const RETURN_STATUS_SET = new Set<string>(STAMP_RETURN_LIST_STATUSES);

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseInventoryListView(
  value?: string | null,
): InventoryListViewValue {
  return value === "returns" ? "returns" : "stamps";
}

export function parseInventoryStampListStatus(
  value?: string | null,
): StampListStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return STAMP_STATUS_SET.has(status)
    ? (status as StampListStatusValue)
    : undefined;
}

export function parseInventoryReturnListStatus(
  value?: string | null,
): StampReturnListStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return RETURN_STATUS_SET.has(status)
    ? (status as StampReturnListStatusValue)
    : undefined;
}

export function parseInventoryListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): InventoryListUrlQuery {
  const pagination = parseListPagination(searchParams);
  const view = parseInventoryListView(one(searchParams.view));
  const rawStatus = one(searchParams.status);
  return {
    organizationId: one(searchParams.organizationId)?.trim() || undefined,
    batchId: one(searchParams.batchId)?.trim() || undefined,
    view,
    status:
      view === "returns"
        ? parseInventoryReturnListStatus(rawStatus)
        : parseInventoryStampListStatus(rawStatus),
    page: pagination.page,
    pageSize:
      pagination.pageSize || DEFAULT_PAGE_SIZE || INVENTORY_LIST_LIMIT_DEFAULT,
  };
}
