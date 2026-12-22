import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

/** OpenAPI GET /field-officers `status` enum. */
export const FIELD_OFFICER_LIST_STATUSES = [
  "ACTIVE",
  "ON_LEAVE",
  "SUSPENDED",
  "DEACTIVATED",
] as const;

export type FieldOfficerListStatus =
  (typeof FIELD_OFFICER_LIST_STATUSES)[number];

export type FieldOfficersListUrlQuery = {
  status?: FieldOfficerListStatus;
  page: number;
  pageSize: number;
};

function one(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

function parseStatus(
  raw: string | undefined,
): FieldOfficerListStatus | undefined {
  if (!raw) return undefined;
  return (FIELD_OFFICER_LIST_STATUSES as readonly string[]).includes(raw)
    ? (raw as FieldOfficerListStatus)
    : undefined;
}

/**
 * URL ↔ list query. OpenAPI GET /field-officers: `page`, `limit`,
 * `sortBy`, `sortOrder`, optional `status`. No search.
 */
export function parseFieldOfficersListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): FieldOfficersListUrlQuery {
  const pagination = parseListPagination(searchParams);
  const status = parseStatus(one(searchParams.status)?.trim());

  return {
    status,
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE,
  };
}
