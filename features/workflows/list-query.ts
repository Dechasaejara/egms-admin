import {
  parseListWorkflowsQuery,
  safeParseListWorkflowsQuery,
  type ListWorkflowsQuery,
} from "@/features/workflows/schemas";

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export function parseWorkflowsListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): ListWorkflowsQuery {
  const parsed = safeParseListWorkflowsQuery({
    page: one(searchParams.page),
    pageSize: one(searchParams.pageSize),
    limit: one(searchParams.limit),
  });
  return parsed.success ? parsed.data : parseListWorkflowsQuery({});
}
