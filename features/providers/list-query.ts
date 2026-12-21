import {
  parseListProvidersQuery,
  safeParseListProvidersQuery,
  type ListProvidersQuery,
} from "@/features/providers/schemas";

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export function parseProvidersListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): ListProvidersQuery {
  const parsed = safeParseListProvidersQuery({
    page: one(searchParams.page),
    pageSize: one(searchParams.pageSize),
    limit: one(searchParams.limit),
  });
  return parsed.success ? parsed.data : parseListProvidersQuery({});
}
