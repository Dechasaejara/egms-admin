import { z } from "zod";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

/**
 * Sibling `egms-docs` was unavailable. Values follow `lib/api/trace.ts`,
 * `lib/api/types.ts` `TraceEntity` / `Shipment`, and the live `/shipments` UI.
 */
export const TRACE_ENTITY_TYPES = [
  "PACKAGE",
  "CASE",
  "CARTON",
  "PALLET",
] as const;

export const SHIPMENTS_LIST_PAGE_DEFAULT = 1;
export const SHIPMENTS_LIST_LIMIT_DEFAULT = 20;
export const SHIPMENTS_LIST_LIMIT_MAX = 100;

export const SHIPMENTS_PERMISSIONS = {
  read: "trace:read",
  create: "trace:create",
  update: "trace:update",
} as const;

export const traceEntityTypeSchema = z.enum(TRACE_ENTITY_TYPES);

const optionalText = z.string().optional();
const optionalNullableText = z.string().nullable().optional();

export const traceEntitySchema = z
  .object({
    id: z.string().min(1),
    entityType: optionalText,
    externalIdentifier: optionalText,
    status: optionalText,
    facilityId: optionalNullableText,
  })
  .passthrough();

export const shipmentSchema = z
  .object({
    id: z.string().min(1),
    status: optionalText,
    reference: optionalText,
    sourceFacilityId: optionalNullableText,
    destinationFacilityId: optionalNullableText,
  })
  .passthrough();

export const createTraceEntityInputSchema = z.object({
  organizationId: z.string().min(1),
  entityType: traceEntityTypeSchema,
  externalIdentifier: z.string().min(1),
  facilityId: optionalText,
  productId: optionalText,
});

export const packTraceEntityInputSchema = z
  .object({
    organizationId: z.string().min(1),
    entityId: z.string().min(1),
    stampIds: z.array(z.string().min(1)).optional(),
    childEntityIds: z.array(z.string().min(1)).optional(),
  })
  .refine(
    (value) =>
      Boolean(value.stampIds?.length) || Boolean(value.childEntityIds?.length),
    { message: "Pack requires stampIds or childEntityIds" },
  );

export const createShipmentInputSchema = z.object({
  organizationId: z.string().min(1),
  sourceFacilityId: optionalText,
  destinationFacilityId: optionalText,
  sourceName: optionalText,
  destinationName: optionalText,
});

export const allocateShipmentInputSchema = z.object({
  organizationId: z.string().min(1),
  shipmentId: z.string().min(1),
  entityIds: z.array(z.string().min(1)).min(1),
});

const optionalSearchQuery = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim();
  return value;
}, z.string().min(1).optional());

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(SHIPMENTS_LIST_LIMIT_MAX).optional());

export const listShipmentsQuerySchema = z
  .object({
    organizationId: optionalSearchQuery,
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const limit = query.limit ?? query.pageSize ?? SHIPMENTS_LIST_LIMIT_DEFAULT;
    return {
      organizationId: query.organizationId,
      page: query.page ?? SHIPMENTS_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type TraceEntityTypeValue = z.infer<typeof traceEntityTypeSchema>;
export type TraceEntityRecord = z.infer<typeof traceEntitySchema>;
export type ShipmentRecord = z.infer<typeof shipmentSchema>;
export type CreateTraceEntityInputValue = z.infer<
  typeof createTraceEntityInputSchema
>;
export type CreateShipmentInputValue = z.infer<typeof createShipmentInputSchema>;
export type ListShipmentsQuery = z.infer<typeof listShipmentsQuerySchema>;

export function parseTraceEntity(input: unknown) {
  return traceEntitySchema.parse(input);
}

export function safeParseTraceEntity(input: unknown) {
  return traceEntitySchema.safeParse(input);
}

export function parseShipment(input: unknown) {
  return shipmentSchema.parse(input);
}

export function safeParseShipment(input: unknown) {
  return shipmentSchema.safeParse(input);
}

export function parseCreateTraceEntityInput(input: unknown) {
  return createTraceEntityInputSchema.parse(input);
}

export function safeParseCreateTraceEntityInput(input: unknown) {
  return createTraceEntityInputSchema.safeParse(input);
}

export function parseListShipmentsQuery(input: unknown) {
  return listShipmentsQuerySchema.parse(input);
}

export function safeParseListShipmentsQuery(input: unknown) {
  return listShipmentsQuerySchema.safeParse(input);
}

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

