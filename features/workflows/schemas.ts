import { z } from "zod";

/**
 * Sibling `egms-docs` was unavailable. Values follow
 * `lib/api/admin.ts` (`listWorkflows`, `listWorkflowInstances`, `upsertWorkflow`),
 * `lib/api/types.ts` (`WorkflowDefinition`, `WorkflowInstance`),
 * `lib/workflow-form.ts`, and `lib/auth/permissions.ts` (`admin:system`).
 */
export const WORKFLOW_LIST_PAGE_DEFAULT = 1;
export const WORKFLOW_LIST_LIMIT_DEFAULT = 20;
export const WORKFLOW_LIST_LIMIT_MAX = 100;
export const WORKFLOW_PERMISSION = "admin:system";

const optionalText = z.string().optional();

export const workflowDefinitionSchema = z
  .object({
    id: optionalText,
    code: z.string().min(1),
    name: z.string().min(1),
    entityType: z.string().min(1),
    definition: z.unknown().optional(),
    isActive: z.boolean().optional(),
  })
  .passthrough();

export const workflowInstanceSchema = z
  .object({
    id: z.string().min(1),
    workflowCode: optionalText,
    entityType: optionalText,
    status: optionalText,
    createdAt: optionalText,
  })
  .passthrough();

export const upsertWorkflowInputSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  entityType: z.string().min(1),
  definition: z.unknown().optional(),
  isActive: z.boolean().optional(),
});

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(WORKFLOW_LIST_LIMIT_MAX).optional());

export const listWorkflowsQuerySchema = z
  .object({
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .strict()
  .transform((query) => {
    const limit = query.limit ?? query.pageSize ?? WORKFLOW_LIST_LIMIT_DEFAULT;
    return {
      page: query.page ?? WORKFLOW_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type WorkflowDefinitionRecord = z.infer<typeof workflowDefinitionSchema>;
export type WorkflowInstanceRecord = z.infer<typeof workflowInstanceSchema>;
export type UpsertWorkflowInputValue = z.infer<typeof upsertWorkflowInputSchema>;
export type ListWorkflowsQuery = z.infer<typeof listWorkflowsQuerySchema>;

export function parseWorkflowDefinition(input: unknown) {
  return workflowDefinitionSchema.parse(input);
}

export function safeParseWorkflowDefinition(input: unknown) {
  return workflowDefinitionSchema.safeParse(input);
}

export function parseWorkflowInstance(input: unknown) {
  return workflowInstanceSchema.parse(input);
}

export function safeParseWorkflowInstance(input: unknown) {
  return workflowInstanceSchema.safeParse(input);
}

export function parseListWorkflowsQuery(input: unknown) {
  return listWorkflowsQuerySchema.parse(input);
}

export function safeParseListWorkflowsQuery(input: unknown) {
  return listWorkflowsQuerySchema.safeParse(input);
}

export function safeParseUpsertWorkflowInput(input: unknown) {
  return upsertWorkflowInputSchema.safeParse(input);
}
