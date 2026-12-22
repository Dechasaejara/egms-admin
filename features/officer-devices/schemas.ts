import { z } from "zod";
import { statusLabel, type Locale } from "@/lib/i18n";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

/**
 * Sibling `egms-docs` was unavailable. Values follow
 * `lib/api/officer-devices.ts`, `lib/officer-devices-list.ts`,
 * `lib/actions/officer-devices.ts`, and `lib/auth/permissions.ts`.
 */
export const OFFICER_DEVICE_TRUST_STATUSES = [
  "UNKNOWN",
  "TRUSTED",
  "REVOKED",
] as const;

export const OFFICER_DEVICE_LIST_PAGE_DEFAULT = 1;
export const OFFICER_DEVICE_LIST_LIMIT_DEFAULT = 20;
export const OFFICER_DEVICE_LIST_LIMIT_MAX = 100;

export const OFFICER_DEVICE_RESET_REASON_MIN = 10;
export const OFFICER_DEVICE_RESET_REASON_MAX = 300;

export const OFFICER_DEVICE_PERMISSIONS = {
  read: "officer-device:read",
  register: "officer-device:register",
  enroll: "officer-device:enroll",
  manage: "officer-device:manage",
} as const;

export const officerDeviceTrustStatusSchema = z.enum(
  OFFICER_DEVICE_TRUST_STATUSES,
);

const optionalText = z.string().optional();

export const officerDeviceSchema = z
  .object({
    id: z.string().min(1),
    deviceCode: optionalText,
    displayName: optionalText,
    manufacturerSerial: optionalText,
    trustStatus: z.union([officerDeviceTrustStatusSchema, z.string().min(1)]).optional(),
    officerId: optionalText,
    created: z.boolean().optional(),
    replacesDeviceId: z.string().nullable().optional(),
    revokedDeviceId: z.string().nullable().optional(),
  })
  .passthrough();

export const officerDeviceDetailSchema = officerDeviceSchema
  .extend({
    assignmentId: optionalText,
    assignment: z
      .object({
        id: optionalText,
        status: optionalText,
        officerId: optionalText,
      })
      .passthrough()
      .nullable()
      .optional(),
    certificate: z
      .object({
        id: optionalText,
        publicKeyPem: optionalText,
        fingerprintSha256: optionalText,
        validUntil: optionalText,
      })
      .passthrough()
      .nullable()
      .optional(),
  })
  .passthrough();

export const registerOfficerDeviceInputSchema = z.object({
  deviceCode: z.string().min(1),
  displayName: z.string().min(1),
  officerId: z.string().min(1),
  manufacturerSerial: optionalText,
});

export const reassignOfficerDeviceInputSchema = z.object({
  officerId: z.string().min(1),
});

export const issueOfficerEnrollmentTokenInputSchema = z.object({
  expiresInMinutes: z.coerce.number().int().min(1).optional(),
});

export const resetOfficerDeviceEnrollmentInputSchema = z.object({
  reason: z
    .string()
    .min(OFFICER_DEVICE_RESET_REASON_MIN)
    .max(OFFICER_DEVICE_RESET_REASON_MAX),
  expiresInMinutes: z.coerce.number().int().min(1).optional(),
});

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(OFFICER_DEVICE_LIST_LIMIT_MAX).optional());

const optionalTrustStatus = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim().toUpperCase();
  return value;
}, officerDeviceTrustStatusSchema.optional());

export const listOfficerDevicesQuerySchema = z
  .object({
    officerId: z.string().min(1).optional(),
    trustStatus: optionalTrustStatus,
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const limit =
      query.limit ?? query.pageSize ?? OFFICER_DEVICE_LIST_LIMIT_DEFAULT;
    return {
      officerId: query.officerId,
      trustStatus: query.trustStatus,
      page: query.page ?? OFFICER_DEVICE_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type OfficerDeviceTrustStatusValue = z.infer<
  typeof officerDeviceTrustStatusSchema
>;
export type OfficerDeviceRecord = z.infer<typeof officerDeviceSchema>;
export type OfficerDeviceDetailRecord = z.infer<typeof officerDeviceDetailSchema>;
export type RegisterOfficerDeviceInputValue = z.infer<
  typeof registerOfficerDeviceInputSchema
>;
export type ReassignOfficerDeviceInputValue = z.infer<
  typeof reassignOfficerDeviceInputSchema
>;
export type ResetOfficerDeviceEnrollmentInputValue = z.infer<
  typeof resetOfficerDeviceEnrollmentInputSchema
>;
export type ListOfficerDevicesQuery = z.infer<
  typeof listOfficerDevicesQuerySchema
>;

export function parseOfficerDevice(input: unknown) {
  return officerDeviceSchema.parse(input);
}

export function safeParseOfficerDevice(input: unknown) {
  return officerDeviceSchema.safeParse(input);
}

export function parseOfficerDeviceDetail(input: unknown) {
  return officerDeviceDetailSchema.parse(input);
}

export function safeParseOfficerDeviceDetail(input: unknown) {
  return officerDeviceDetailSchema.safeParse(input);
}

export function parseRegisterOfficerDeviceInput(input: unknown) {
  return registerOfficerDeviceInputSchema.parse(input);
}

export function safeParseRegisterOfficerDeviceInput(input: unknown) {
  return registerOfficerDeviceInputSchema.safeParse(input);
}

export function parseResetOfficerDeviceEnrollmentInput(input: unknown) {
  return resetOfficerDeviceEnrollmentInputSchema.parse(input);
}

export function safeParseResetOfficerDeviceEnrollmentInput(input: unknown) {
  return resetOfficerDeviceEnrollmentInputSchema.safeParse(input);
}

export function parseListOfficerDevicesQuery(input: unknown) {
  return listOfficerDevicesQuerySchema.parse(input);
}

export function safeParseListOfficerDevicesQuery(input: unknown) {
  return listOfficerDevicesQuerySchema.safeParse(input);
}

export type OfficerDevicesListUrlQuery = {
  officerId?: string;
  trustStatus?: OfficerDeviceTrustStatusValue;
  page: number;
  pageSize: number;
};

const TRUST_STATUS_SET = new Set<string>(OFFICER_DEVICE_TRUST_STATUSES);

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseOfficerDeviceTrustStatus(
  value?: string | null,
): OfficerDeviceTrustStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return TRUST_STATUS_SET.has(status)
    ? (status as OfficerDeviceTrustStatusValue)
    : undefined;
}

export function officerDeviceTrustFacetOptions(locale: Locale) {
  return OFFICER_DEVICE_TRUST_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
  }));
}

export function parseOfficerDevicesListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): OfficerDevicesListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    officerId: one(searchParams.officerId)?.trim() || undefined,
    trustStatus: parseOfficerDeviceTrustStatus(one(searchParams.trustStatus)),
    page: pagination.page,
    pageSize:
      pagination.pageSize || DEFAULT_PAGE_SIZE || OFFICER_DEVICE_LIST_LIMIT_DEFAULT,
  };
}

