import {
  parseListTemplatesQuery,
  safeParseListTemplatesQuery,
  type ListTemplatesQuery,
} from "@/features/templates/schemas";

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export function parseTemplatesListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): ListTemplatesQuery {
  const parsed = safeParseListTemplatesQuery({
    page: one(searchParams.page),
    pageSize: one(searchParams.pageSize),
    limit: one(searchParams.limit),
  });
  return parsed.success ? parsed.data : parseListTemplatesQuery({});
}
