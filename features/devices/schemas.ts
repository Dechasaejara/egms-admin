import { z } from "zod";
import { titleCase } from "@/lib/format";
import { statusLabel, type Locale } from "@/lib/i18n";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

/**
 * Sibling `egms-docs` was unavailable. Values follow
 * `lib/api/device-monitor.ts`, `lib/device-monitor-list.ts`,
 * `lib/monitor-device.ts`, `lib/api/factory-print.ts`, and
 * `lib/auth/permissions.ts`.
 */
export const DEVICE_MONITOR_LIST_TYPES = [
  "PRINTER",
  "CAMERA",
  "SCANNER",
  "SENSOR",
  "VALIDATION_DEVICE",
  "PACKAGING_DEVICE",
  "PRODUCTION_LINE_CONTROLLER",
  "OTHER",
] as const;

export const DEVICE_MONITOR_LIST_PRESENCES = ["ONLINE", "OFFLINE"] as const;

export const DEVICE_MONITOR_RUN_PRESENCES = ["ONLINE", "DEGRADED"] as const;

export const DEVICE_STORED_LIFECYCLE_STATUSES = [
  "SUSPENDED",
  "REVOKED",
  "DECOMMISSIONED",
  "PROVISIONING",
] as const;

export const PRINTER_CLASSES = ["LINE", "HANDHELD"] as const;

export const PRINTER_RUN_COMMANDS = ["START", "STOP"] as const;

export const DEVICE_LIST_PAGE_DEFAULT = 1;
export const DEVICE_LIST_LIMIT_DEFAULT = 20;
export const DEVICE_LIST_LIMIT_MAX = 100;

export const DEVICE_MONITOR_PERMISSIONS = {
  read: "factory-device:read",
  manage: "factory-device:manage",
  register: "factory-device:register",
  printConfirmation: "admin:system", // pragma: allowlist secret
  printerRun: "production-line:operate",
} as const;

export const deviceMonitorListTypeSchema = z.enum(DEVICE_MONITOR_LIST_TYPES);
export const deviceMonitorListPresenceSchema = z.enum(
  DEVICE_MONITOR_LIST_PRESENCES,
);
export const deviceMonitorRunPresenceSchema = z.enum(
  DEVICE_MONITOR_RUN_PRESENCES,
);
export const deviceStoredLifecycleStatusSchema = z.enum(
  DEVICE_STORED_LIFECYCLE_STATUSES,
);
export const printerClassSchema = z.enum(PRINTER_CLASSES);
export const printerRunCommandSchema = z.enum(PRINTER_RUN_COMMANDS);

const optionalText = z.string().optional();

export const deviceMonitorRowSchema = z
  .object({
    id: z.string().min(1),
    deviceCode: optionalText,
    type: optionalText,
    printerClass: optionalText,
    printConfirmationRequired: z.boolean().optional(),
    status: optionalText,
    presence: optionalText,
    lastSeenAt: z.string().nullable().optional(),
    organization: z
      .object({
        id: z.string().min(1),
        organizationCode: optionalText,
        legalNameEn: optionalText,
        legalNameAm: optionalText,
        tin: optionalText,
      })
      .passthrough()
      .optional(),
    facility: z
      .object({
        id: z.string().min(1),
        nameEn: optionalText,
        nameAm: optionalText,
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

export const registerPrinterInputSchema = z.object({
  facilityId: z.string().min(1),
  deviceCode: z.string().min(1),
  printerClass: printerClassSchema,
});

export const reclassifyPrinterInputSchema = z.object({
  deviceId: z.string().min(1),
  printerClass: printerClassSchema,
});

export const setPrintConfirmationInputSchema = z.object({
  deviceId: z.string().min(1),
  required: z.boolean(),
});

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(DEVICE_LIST_LIMIT_MAX).optional());

const optionalEnumQuery = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((value) => {
    if (value == null) return undefined;
    if (typeof value === "string" && value.trim() === "") return undefined;
    if (typeof value === "string") return value.trim().toUpperCase();
    return value;
  }, schema.optional());

export const listDeviceMonitorQuerySchema = z
  .object({
    organizationId: z.string().min(1).optional(),
    facilityId: z.string().min(1).optional(),
    type: optionalEnumQuery(deviceMonitorListTypeSchema),
    presence: optionalEnumQuery(deviceMonitorListPresenceSchema),
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const limit = query.limit ?? query.pageSize ?? DEVICE_LIST_LIMIT_DEFAULT;
    return {
      organizationId: query.organizationId,
      facilityId: query.facilityId,
      type: query.type,
      presence: query.presence,
      page: query.page ?? DEVICE_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type DeviceMonitorListTypeValue = z.infer<
  typeof deviceMonitorListTypeSchema
>;
export type DeviceMonitorListPresenceValue = z.infer<
  typeof deviceMonitorListPresenceSchema
>;
export type PrinterClassValue = z.infer<typeof printerClassSchema>;
export type PrinterRunCommandValue = z.infer<typeof printerRunCommandSchema>;
export type DeviceMonitorRowValue = z.infer<typeof deviceMonitorRowSchema>;
export type RegisterPrinterInputValue = z.infer<
  typeof registerPrinterInputSchema
>;
export type ReclassifyPrinterInputValue = z.infer<
  typeof reclassifyPrinterInputSchema
>;
export type ListDeviceMonitorQuery = z.infer<typeof listDeviceMonitorQuerySchema>;

export function parseDeviceMonitorRow(input: unknown) {
  return deviceMonitorRowSchema.parse(input);
}

export function safeParseDeviceMonitorRow(input: unknown) {
  return deviceMonitorRowSchema.safeParse(input);
}

export function parseRegisterPrinterInput(input: unknown) {
  return registerPrinterInputSchema.parse(input);
}

export function safeParseRegisterPrinterInput(input: unknown) {
  return registerPrinterInputSchema.safeParse(input);
}

export function parseReclassifyPrinterInput(input: unknown) {
  return reclassifyPrinterInputSchema.parse(input);
}

export function safeParseReclassifyPrinterInput(input: unknown) {
  return reclassifyPrinterInputSchema.safeParse(input);
}

export function parseListDeviceMonitorQuery(input: unknown) {
  return listDeviceMonitorQuerySchema.parse(input);
}

export function safeParseListDeviceMonitorQuery(input: unknown) {
  return listDeviceMonitorQuerySchema.safeParse(input);
}

export type DevicesListUrlQuery = {
  organizationId?: string;
  facilityId?: string;
  type?: DeviceMonitorListTypeValue;
  presence?: DeviceMonitorListPresenceValue;
  page: number;
  pageSize: number;
  tab?: string;
};

const TYPE_SET = new Set<string>(DEVICE_MONITOR_LIST_TYPES);
const PRESENCE_SET = new Set<string>(DEVICE_MONITOR_LIST_PRESENCES);

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseDeviceMonitorListType(
  value?: string | null,
): DeviceMonitorListTypeValue | undefined {
  const type = value?.trim().toUpperCase();
  if (!type) return undefined;
  return TYPE_SET.has(type) ? (type as DeviceMonitorListTypeValue) : undefined;
}

export function parseDeviceMonitorListPresence(
  value?: string | null,
): DeviceMonitorListPresenceValue | undefined {
  const presence = value?.trim().toUpperCase();
  if (!presence) return undefined;
  return PRESENCE_SET.has(presence)
    ? (presence as DeviceMonitorListPresenceValue)
    : undefined;
}

export function deviceMonitorTypeFacetOptions() {
  return DEVICE_MONITOR_LIST_TYPES.map((type) => ({
    value: type,
    label: titleCase(type),
    searchText: type,
  }));
}

export function deviceMonitorPresenceFacetOptions(locale: Locale) {
  return DEVICE_MONITOR_LIST_PRESENCES.map((presence) => ({
    value: presence,
    label: statusLabel(locale, presence),
  }));
}

export function parseDevicesListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): DevicesListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    organizationId: one(searchParams.organizationId)?.trim() || undefined,
    facilityId: one(searchParams.facilityId)?.trim() || undefined,
    type: parseDeviceMonitorListType(one(searchParams.type)),
    presence: parseDeviceMonitorListPresence(one(searchParams.presence)),
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE || DEVICE_LIST_LIMIT_DEFAULT,
    tab: one(searchParams.tab)?.trim() || undefined,
  };
}

