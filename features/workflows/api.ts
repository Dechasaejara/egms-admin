import "server-only";

import { listWorkflowInstances, listWorkflows } from "@/lib/api/admin";
import type {
  Paginated,
  WorkflowDefinition,
  WorkflowInstance,
} from "@/lib/api/types";
import {
  listWorkflowsQuerySchema,
  workflowDefinitionSchema,
  workflowInstanceSchema,
  type ListWorkflowsQuery,
} from "@/features/workflows/schemas";

function logWorkflowParseFailure(scope: string, error: unknown) {
  console.error(`Workflow ${scope} failed schema parse`, error);
}

function keepDefinition(
  scope: string,
  row: WorkflowDefinition,
): WorkflowDefinition {
  const parsed = workflowDefinitionSchema.safeParse(row);
  if (!parsed.success) {
    logWorkflowParseFailure(scope, parsed.error.flatten());
  }
  return row;
}

function keepInstance(scope: string, row: WorkflowInstance): WorkflowInstance {
  const parsed = workflowInstanceSchema.safeParse(row);
  if (!parsed.success) {
    logWorkflowParseFailure(scope, parsed.error.flatten());
  }
  return row;
}

function paginateRows<T>(rows: T[], page: number, pageSize: number): Paginated<T> {
  const totalItems = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize) || 1);
  const currentPage = Math.min(Math.max(page, 1), totalPages);
  const start = (currentPage - 1) * pageSize;
  return {
    data: rows.slice(start, start + pageSize),
    pageInfo: {
      currentPage,
      pageSize,
      totalPages,
      totalItems,
      hasNextPage: currentPage < totalPages,
      hasPreviousPage: currentPage > 1,
    },
  };
}

export async function listWorkflowsForFeature(
  token: string,
  filters: ListWorkflowsQuery | Record<string, unknown> = {},
): Promise<Paginated<WorkflowDefinition>> {
  const query = listWorkflowsQuerySchema.parse(filters);
  const rows = await listWorkflows(token);
  return paginateRows(
    rows.map((row) => keepDefinition("definition list row", row)),
    query.page,
    query.pageSize,
  );
}

export async function listWorkflowInstancesForFeature(
  token: string,
  filters: ListWorkflowsQuery | Record<string, unknown> = {},
): Promise<Paginated<WorkflowInstance>> {
  const query = listWorkflowsQuerySchema.parse(filters);
  const rows = await listWorkflowInstances(token);
  return paginateRows(
    rows.map((row) => keepInstance("instance list row", row)),
    query.page,
    query.pageSize,
  );
}

export { listWorkflowInstances, listWorkflows };
