import { z } from "zod";
import {
  AUDIT_DEFAULT_WINDOW_DAYS,
  AUDIT_MAX_RANGE_DAYS,
  AUDIT_MAX_ROW_OFFSET,
} from "@/features/audit/audit-query";

/**
 * Sibling `egms-docs` was unavailable. Values follow live `lib/api/audit.ts`
 * (`GET /admin/audit-events`, `GET /admin/audit-events/export`),
 * `lib/audit-query.ts`, and `lib/auth/permissions.ts` (`admin:system`).
 */
export const AUDIT_LIST_PAGE_DEFAULT = 1;
export const AUDIT_LIST_LIMIT_DEFAULT = 20;
export const AUDIT_LIST_LIMIT_MAX = 100;

export const AUDIT_READ_PERMISSION = "admin:system";

export {
  AUDIT_DEFAULT_WINDOW_DAYS,
  AUDIT_MAX_RANGE_DAYS,
  AUDIT_MAX_ROW_OFFSET,
};

const optionalText = z.string().optional();
const optionalNullableText = z.string().nullable().optional();

export const auditEventSchema = z
  .object({
    id: z.string().min(1),
    actorType: optionalText,
    outcome: optionalText,
    actorUserId: optionalText,
    organizationId: optionalText,
    action: optionalText,
    resourceType: optionalText,
    resourceId: optionalText,
    createdAt: optionalText,
    timestamp: optionalText,
    message: optionalNullableText,
    ipAddress: optionalNullableText,
    userAgent: optionalNullableText,
    correlationId: optionalNullableText,
  })
  .passthrough();

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(AUDIT_LIST_LIMIT_MAX).optional());

const optionalFilterText = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  return value;
}, z.string().min(1).optional());

function listPaginationTransform<
  T extends { page?: number; pageSize?: number; limit?: number },
>(query: T) {
  const limit = query.limit ?? query.pageSize ?? AUDIT_LIST_LIMIT_DEFAULT;
  return {
    ...query,
    page: query.page ?? AUDIT_LIST_PAGE_DEFAULT,
    limit,
    pageSize: limit,
  };
}

export const listAuditEventsQuerySchema = z
  .object({
    organizationId: optionalFilterText,
    from: optionalFilterText,
    to: optionalFilterText,
    resourceType: optionalFilterText,
    action: optionalFilterText,
    actorUserId: optionalFilterText,
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .strict()
  .transform(listPaginationTransform);

export const exportAuditEventsQuerySchema = z
  .object({
    from: z.string().min(1),
    to: z.string().min(1),
    organizationId: optionalFilterText,
  })
  .strict();

export type AuditEventRecord = z.infer<typeof auditEventSchema>;
export type ListAuditEventsQuery = z.infer<typeof listAuditEventsQuerySchema>;
export type ExportAuditEventsQuery = z.infer<typeof exportAuditEventsQuerySchema>;

export function parseAuditEvent(input: unknown) {
  return auditEventSchema.parse(input);
}

export function safeParseAuditEvent(input: unknown) {
  return auditEventSchema.safeParse(input);
}

export function parseListAuditEventsQuery(input: unknown) {
  return listAuditEventsQuerySchema.parse(input);
}

export function safeParseListAuditEventsQuery(input: unknown) {
  return listAuditEventsQuerySchema.safeParse(input);
}

export function parseExportAuditEventsQuery(input: unknown) {
  return exportAuditEventsQuerySchema.parse(input);
}

export function safeParseExportAuditEventsQuery(input: unknown) {
  return exportAuditEventsQuerySchema.safeParse(input);
}
