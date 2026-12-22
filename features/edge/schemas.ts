import { z } from "zod";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

/**
 * Sibling `egms-docs` was unavailable. Values follow live `lib/api/edge.ts`,
 * `lib/api/types.ts` (`EdgeGateway`, `EdgeDevice`), the `/edge` register form,
 * and `lib/auth/permissions.ts` (`factory-device:read|register|manage`).
 */
export const EDGE_DEVICE_TYPES = [
  "SCANNER",
  "CAMERA",
  "VALIDATION_DEVICE",
  "PACKAGING_DEVICE",
  "SENSOR",
  "PRODUCTION_LINE_CONTROLLER",
  "OTHER",
] as const;

export const EDGE_LIST_TABS = ["gateways", "devices"] as const;
export const EDGE_LIST_TAB_DEFAULT = "gateways" as const;

export const EDGE_LIST_PAGE_DEFAULT = 1;
export const EDGE_LIST_LIMIT_DEFAULT = 20;
export const EDGE_LIST_LIMIT_MAX = 100;
export const EDGE_GATEWAY_LOOKUP_LIMIT = 100;

export const EDGE_READ_PERMISSION = "factory-device:read";
export const EDGE_REGISTER_PERMISSION = "factory-device:register";
export const EDGE_MANAGE_PERMISSION = "factory-device:manage";

export const edgeDeviceTypeSchema = z.enum(EDGE_DEVICE_TYPES);
export const edgeListTabSchema = z.enum(EDGE_LIST_TABS);

const optionalText = z.string().optional();
const optionalNullableText = z.string().nullable().optional();

export const edgeGatewaySchema = z
  .object({
    id: z.string().min(1),
    organizationId: optionalText,
    facilityId: optionalText,
    gatewayCode: optionalText,
    hardwareSerial: optionalText,
    status: optionalText,
    lastSeenAt: optionalNullableText,
    operatingMode: optionalNullableText,
    deviceKey: optionalText,
  })
  .passthrough();

export const edgeDeviceSchema = z
  .object({
    id: z.string().min(1),
    organizationId: optionalText,
    facilityId: optionalText,
    edgeGatewayId: optionalNullableText,
    productionLineId: optionalNullableText,
    deviceCode: optionalText,
    type: optionalText,
    status: optionalText,
    lastSeenAt: optionalNullableText,
    deviceKey: optionalText,
  })
  .passthrough();

export const provisionEdgeGatewayInputSchema = z.object({
  organizationId: z.string().min(1),
  facilityId: z.string().min(1),
  gatewayCode: z.string().min(1),
  hardwareSerial: z.string().min(1),
});

export const registerEdgeDeviceInputSchema = z.object({
  organizationId: z.string().min(1),
  facilityId: z.string().min(1),
  deviceCode: z.string().min(1),
  type: edgeDeviceTypeSchema,
  edgeGatewayId: z.string().min(1).optional(),
  productionLineId: z.string().min(1).optional(),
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
}, z.coerce.number().int().min(1).max(EDGE_LIST_LIMIT_MAX).optional());

function listPaginationTransform<
  T extends { page?: number; pageSize?: number; limit?: number },
>(query: T) {
  const limit = query.limit ?? query.pageSize ?? EDGE_LIST_LIMIT_DEFAULT;
  return {
    ...query,
    page: query.page ?? EDGE_LIST_PAGE_DEFAULT,
    limit,
    pageSize: limit,
  };
}

export const listEdgeGatewaysQuerySchema = z
  .object({
    organizationId: z.string().min(1),
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .strict()
  .transform(listPaginationTransform);

export const listEdgeDevicesQuerySchema = z
  .object({
    organizationId: z.string().min(1),
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .strict()
  .transform(listPaginationTransform);

export const listEdgeFleetQuerySchema = z
  .object({
    organizationId: optionalSearchQuery,
    tab: z.preprocess((value) => {
      if (value == null) return undefined;
      if (typeof value === "string" && value.trim() === "") return undefined;
      if (typeof value === "string") return value.trim().toLowerCase();
      return value;
    }, edgeListTabSchema.optional()),
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const paged = listPaginationTransform(query);
    return {
      ...paged,
      tab: paged.tab ?? EDGE_LIST_TAB_DEFAULT,
    };
  });

export type EdgeDeviceTypeValue = z.infer<typeof edgeDeviceTypeSchema>;
export type EdgeListTabValue = z.infer<typeof edgeListTabSchema>;
export type EdgeGatewayRecord = z.infer<typeof edgeGatewaySchema>;
export type EdgeDeviceRecord = z.infer<typeof edgeDeviceSchema>;
export type ProvisionEdgeGatewayInputValue = z.infer<
  typeof provisionEdgeGatewayInputSchema
>;
export type RegisterEdgeDeviceInputValue = z.infer<
  typeof registerEdgeDeviceInputSchema
>;
export type ListEdgeGatewaysQuery = z.infer<typeof listEdgeGatewaysQuerySchema>;
export type ListEdgeDevicesQuery = z.infer<typeof listEdgeDevicesQuerySchema>;
export type ListEdgeFleetQuery = z.infer<typeof listEdgeFleetQuerySchema>;

export function parseEdgeGateway(input: unknown) {
  return edgeGatewaySchema.parse(input);
}

export function safeParseEdgeGateway(input: unknown) {
  return edgeGatewaySchema.safeParse(input);
}

export function parseEdgeDevice(input: unknown) {
  return edgeDeviceSchema.parse(input);
}

export function safeParseEdgeDevice(input: unknown) {
  return edgeDeviceSchema.safeParse(input);
}

export function parseProvisionEdgeGatewayInput(input: unknown) {
  return provisionEdgeGatewayInputSchema.parse(input);
}

export function safeParseProvisionEdgeGatewayInput(input: unknown) {
  return provisionEdgeGatewayInputSchema.safeParse(input);
}

export function parseRegisterEdgeDeviceInput(input: unknown) {
  return registerEdgeDeviceInputSchema.parse(input);
}

export function safeParseRegisterEdgeDeviceInput(input: unknown) {
  return registerEdgeDeviceInputSchema.safeParse(input);
}

export function parseListEdgeGatewaysQuery(input: unknown) {
  return listEdgeGatewaysQuerySchema.parse(input);
}

export function safeParseListEdgeGatewaysQuery(input: unknown) {
  return listEdgeGatewaysQuerySchema.safeParse(input);
}

export function parseListEdgeDevicesQuery(input: unknown) {
  return listEdgeDevicesQuerySchema.parse(input);
}

export function safeParseListEdgeDevicesQuery(input: unknown) {
  return listEdgeDevicesQuerySchema.safeParse(input);
}

export function parseListEdgeFleetQuery(input: unknown) {
  return listEdgeFleetQuerySchema.parse(input);
}

export function safeParseListEdgeFleetQuery(input: unknown) {
  return listEdgeFleetQuerySchema.safeParse(input);
}

const DEVICE_TYPE_SET = new Set<string>(EDGE_DEVICE_TYPES);
const TAB_SET = new Set<string>(EDGE_LIST_TABS);

export function parseEdgeDeviceType(
  value?: string | null,
): EdgeDeviceTypeValue | undefined {
  const type = value?.trim().toUpperCase();
  if (!type) return undefined;
  return DEVICE_TYPE_SET.has(type) ? (type as EdgeDeviceTypeValue) : undefined;
}

export function parseEdgeListTab(value?: string | null): EdgeListTabValue {
  const tab = value?.trim().toLowerCase();
  if (tab && TAB_SET.has(tab)) return tab as EdgeListTabValue;
  return EDGE_LIST_TAB_DEFAULT;
}

export type EdgeListUrlQuery = {
  organizationId?: string;
  tab: EdgeListTabValue;
  page: number;
  pageSize: number;
};

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseEdgeListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): EdgeListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    organizationId: one(searchParams.organizationId)?.trim() || undefined,
    tab: parseEdgeListTab(one(searchParams.tab)),
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE,
  };
}

export function edgeListHref(query: {
  organizationId?: string;
  tab?: EdgeListTabValue;
  page?: number;
  pageSize?: number;
}) {
  const params = new URLSearchParams();
  if (query.organizationId) params.set("organizationId", query.organizationId);
  if (query.tab && query.tab !== "gateways") params.set("tab", query.tab);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  if (query.pageSize && query.pageSize !== DEFAULT_PAGE_SIZE) {
    params.set("pageSize", String(query.pageSize));
  }
  const search = params.toString();
  return search ? `/edge?${search}` : "/edge";
}

export function edgeGatewayHref(id: string, organizationId?: string) {
  return organizationId
    ? `/edge/gateways/${id}?organizationId=${encodeURIComponent(organizationId)}`
    : `/edge/gateways/${id}`;
}

export function edgeDeviceHref(id: string, organizationId?: string) {
  return organizationId
    ? `/edge/devices/${id}?organizationId=${encodeURIComponent(organizationId)}`
    : `/edge/devices/${id}`;
}

