import { z } from "zod";
import {
  STAMP_LIST_STATUSES,
  STAMP_RETURN_LIST_STATUSES,
} from "@/features/inventory/inventory-list";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

/**
 * Sibling `egms-docs` was unavailable. Values follow `lib/inventory-list.ts`,
 * `lib/api/stamps.ts`, and the live `/inventory` list/detail UI.
 */
export { STAMP_LIST_STATUSES, STAMP_RETURN_LIST_STATUSES };

export const INVENTORY_LIST_VIEWS = ["stamps", "returns"] as const;

export const INVENTORY_LIST_PAGE_DEFAULT = 1;
export const INVENTORY_LIST_LIMIT_DEFAULT = 20;
export const INVENTORY_LIST_LIMIT_MAX = 100;

export const INVENTORY_PERMISSIONS = {
  read: "stamp:read",
  order: "stamp:order",
  manage: "stamp:manage",
  approve: "stamp:approve",
} as const;

export const stampListStatusSchema = z.enum(STAMP_LIST_STATUSES);
export const stampReturnListStatusSchema = z.enum(STAMP_RETURN_LIST_STATUSES);
export const inventoryListViewSchema = z.enum(INVENTORY_LIST_VIEWS);

const optionalText = z.string().optional();

export const inventoryStampSchema = z
  .object({
    id: z.string().min(1),
    uid: optionalText,
    status: optionalText,
    batchId: optionalText,
    productId: optionalText,
    facilityId: optionalText,
    organizationId: optionalText,
    returnId: optionalText,
    activatedAt: optionalText,
    affixedAt: optionalText,
    createdAt: optionalText,
  })
  .passthrough();

export const inventoryStampReturnSchema = z
  .object({
    id: z.string().min(1),
    stampId: optionalText,
    stampIds: z.array(z.string()).optional(),
    organizationId: optionalText,
    facilityId: optionalText,
    reasonCode: optionalText,
    reason: optionalText,
    status: optionalText,
  })
  .passthrough();

const optionalStatusQuery = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((value) => {
    if (value == null) return undefined;
    if (typeof value === "string" && value.trim() === "") return undefined;
    if (typeof value === "string") return value.trim().toUpperCase();
    return value;
  }, schema.optional());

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
}, z.coerce.number().int().min(1).max(INVENTORY_LIST_LIMIT_MAX).optional());

const optionalView = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim().toLowerCase();
  return value;
}, inventoryListViewSchema.optional());

export const listInventoryQuerySchema = z
  .object({
    organizationId: optionalSearchQuery,
    batchId: optionalSearchQuery,
    view: optionalView,
    status: z.string().optional(),
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query, ctx) => {
    const view = query.view ?? "stamps";
    const rawStatus =
      typeof query.status === "string" && query.status.trim()
        ? query.status.trim().toUpperCase()
        : undefined;
    let status: string | undefined;
    if (rawStatus) {
      const parsed =
        view === "returns"
          ? stampReturnListStatusSchema.safeParse(rawStatus)
          : stampListStatusSchema.safeParse(rawStatus);
      if (!parsed.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["status"],
          message: "Undocumented inventory list status",
        });
        return z.NEVER;
      }
      status = parsed.data;
    }
    const limit = query.limit ?? query.pageSize ?? INVENTORY_LIST_LIMIT_DEFAULT;
    return {
      organizationId: query.organizationId,
      batchId: query.batchId,
      view,
      status,
      page: query.page ?? INVENTORY_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export const listInventoryStampsQuerySchema = z
  .object({
    organizationId: optionalSearchQuery,
    batchId: optionalSearchQuery,
    status: optionalStatusQuery(stampListStatusSchema),
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const limit = query.limit ?? query.pageSize ?? INVENTORY_LIST_LIMIT_DEFAULT;
    return {
      organizationId: query.organizationId,
      batchId: query.batchId,
      status: query.status,
      page: query.page ?? INVENTORY_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export const listInventoryReturnsQuerySchema = z
  .object({
    organizationId: optionalSearchQuery,
    status: optionalStatusQuery(stampReturnListStatusSchema),
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const limit = query.limit ?? query.pageSize ?? INVENTORY_LIST_LIMIT_DEFAULT;
    return {
      organizationId: query.organizationId,
      status: query.status,
      page: query.page ?? INVENTORY_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type StampListStatusValue = z.infer<typeof stampListStatusSchema>;
export type StampReturnListStatusValue = z.infer<
  typeof stampReturnListStatusSchema
>;
export type InventoryListViewValue = z.infer<typeof inventoryListViewSchema>;
export type InventoryStampRecord = z.infer<typeof inventoryStampSchema>;
export type InventoryStampReturnRecord = z.infer<
  typeof inventoryStampReturnSchema
>;
export type ListInventoryQuery = z.infer<typeof listInventoryQuerySchema>;
export type ListInventoryStampsQuery = z.infer<
  typeof listInventoryStampsQuerySchema
>;
export type ListInventoryReturnsQuery = z.infer<
  typeof listInventoryReturnsQuerySchema
>;

export function parseInventoryStamp(input: unknown) {
  return inventoryStampSchema.parse(input);
}

export function safeParseInventoryStamp(input: unknown) {
  return inventoryStampSchema.safeParse(input);
}

export function parseListInventoryQuery(input: unknown) {
  return listInventoryQuerySchema.parse(input);
}

export function safeParseListInventoryQuery(input: unknown) {
  return listInventoryQuerySchema.safeParse(input);
}

export function parseListInventoryStampsQuery(input: unknown) {
  return listInventoryStampsQuerySchema.parse(input);
}

export function safeParseListInventoryStampsQuery(input: unknown) {
  return listInventoryStampsQuerySchema.safeParse(input);
}

export function parseListInventoryReturnsQuery(input: unknown) {
  return listInventoryReturnsQuerySchema.parse(input);
}

export function safeParseListInventoryReturnsQuery(input: unknown) {
  return listInventoryReturnsQuerySchema.safeParse(input);
}

export type InventoryListUrlQuery = {
  organizationId?: string;
  batchId?: string;
  view: InventoryListViewValue;
  status?: StampListStatusValue | StampReturnListStatusValue;
  page: number;
  pageSize: number;
};

const STAMP_STATUS_SET = new Set<string>(STAMP_LIST_STATUSES);
const RETURN_STATUS_SET = new Set<string>(STAMP_RETURN_LIST_STATUSES);

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseInventoryListView(
  value?: string | null,
): InventoryListViewValue {
  return value === "returns" ? "returns" : "stamps";
}

export function parseInventoryStampListStatus(
  value?: string | null,
): StampListStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return STAMP_STATUS_SET.has(status)
    ? (status as StampListStatusValue)
    : undefined;
}

export function parseInventoryReturnListStatus(
  value?: string | null,
): StampReturnListStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return RETURN_STATUS_SET.has(status)
    ? (status as StampReturnListStatusValue)
    : undefined;
}

export function parseInventoryListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): InventoryListUrlQuery {
  const pagination = parseListPagination(searchParams);
  const view = parseInventoryListView(one(searchParams.view));
  const rawStatus = one(searchParams.status);
  return {
    organizationId: one(searchParams.organizationId)?.trim() || undefined,
    batchId: one(searchParams.batchId)?.trim() || undefined,
    view,
    status:
      view === "returns"
        ? parseInventoryReturnListStatus(rawStatus)
        : parseInventoryStampListStatus(rawStatus),
    page: pagination.page,
    pageSize:
      pagination.pageSize || DEFAULT_PAGE_SIZE || INVENTORY_LIST_LIMIT_DEFAULT,
  };
}

