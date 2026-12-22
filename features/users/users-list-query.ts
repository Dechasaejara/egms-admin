import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";
import type { DataGridSort } from "@dechasaejara/react";

/** UI column id → GET /users `sortBy` field. */
export const USER_LIST_SORT_FIELDS = {
  user: "username",
  type: "userType",
  provider: "accountProvider",
  loginLock: "lockedUntil",
  status: "status",
  createdAt: "createdAt",
  email: "email",
} as const;

export type UserListSortColumn = keyof typeof USER_LIST_SORT_FIELDS;

export type UsersListUrlQuery = {
  page: number;
  pageSize: number;
  sortBy: string;
  sortOrder: "asc" | "desc";
  sort: DataGridSort;
};

function one(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

function parseSort(
  sortByRaw: string | undefined,
  sortOrderRaw: string | undefined,
): { sortBy: string; sortOrder: "asc" | "desc"; sort: DataGridSort } {
  const sortOrder = sortOrderRaw === "asc" ? "asc" : "desc";
  const entry = Object.entries(USER_LIST_SORT_FIELDS).find(
    ([, field]) => field === sortByRaw,
  );
  if (entry) {
    return {
      sortBy: entry[1],
      sortOrder,
      sort: { columnId: entry[0], direction: sortOrder },
    };
  }
  return {
    sortBy: "createdAt",
    sortOrder: sortOrderRaw === "asc" ? "asc" : "desc",
    sort: null,
  };
}

/**
 * URL ↔ list query. Gateway GET /users supports `page`, `limit`,
 * `sortBy`, `sortOrder` only — unknown keys 400.
 */
export function parseUsersListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): UsersListUrlQuery {
  const pagination = parseListPagination(searchParams);
  const { sortBy, sortOrder, sort } = parseSort(
    one(searchParams.sortBy)?.trim(),
    one(searchParams.sortOrder)?.trim(),
  );

  return {
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE,
    sortBy,
    sortOrder,
    sort,
  };
}

export function usersListSortToApi(sort: DataGridSort): {
  sortBy: string;
  sortOrder: "asc" | "desc";
} {
  if (!sort) return { sortBy: "createdAt", sortOrder: "desc" };
  const field =
    USER_LIST_SORT_FIELDS[sort.columnId as UserListSortColumn] ?? "createdAt";
  return { sortBy: field, sortOrder: sort.direction };
}
