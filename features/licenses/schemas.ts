import { z } from "zod";
import { LICENSE_TYPE_CODES } from "@/lib/api/types";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";
import { statusLabel, type Locale } from "@/lib/i18n";

/**
 * Application lifecycle values used by `licenseApplicationActions`, plus
 * terminal outcomes the list/detail UI already renders. Sibling `egms-docs`
 * was unavailable; these follow `lib/api/licenses.ts` and `lib/workflow.ts`.
 */
export const LICENSE_APPLICATION_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "PAYMENT_VERIFIED",
  "APPROVED",
  "REJECTED",
  "WITHDRAWN",
] as const;

/**
 * Issued-license lifecycle values used by `issuedLicenseActions`, plus the
 * revoke outcome.
 */
export const ISSUED_LICENSE_STATUSES = [
  "ISSUED",
  "ACTIVE",
  "SUSPENDED",
  "REVOKED",
  "EXPIRED",
] as const;

export const LICENSE_DOCUMENT_TYPES = [
  "TRADE_LICENSE",
  "TIN_CERTIFICATE",
  "FACILITY_PERMIT",
  "PRODUCT_REGISTRATION",
  "OTHER",
] as const;

export const LICENSES_LIST_VIEWS = ["applications", "issued"] as const;

export { LICENSE_TYPE_CODES };

export const LICENSE_LIST_PAGE_DEFAULT = 1;
export const LICENSE_LIST_LIMIT_DEFAULT = 20;
export const LICENSE_LIST_LIMIT_MAX = 100;

export const licenseApplicationStatusSchema = z.enum(LICENSE_APPLICATION_STATUSES);
export const issuedLicenseStatusSchema = z.enum(ISSUED_LICENSE_STATUSES);
export const licenseTypeCodeSchema = z.enum(LICENSE_TYPE_CODES);
export const licenseDocumentTypeSchema = z.enum(LICENSE_DOCUMENT_TYPES);
export const licensesListViewSchema = z.enum(LICENSES_LIST_VIEWS);

const optionalText = z.string().optional();
const applicationStatusFieldSchema = z.union([
  licenseApplicationStatusSchema,
  z.string().min(1),
]);
const issuedStatusFieldSchema = z.union([
  issuedLicenseStatusSchema,
  z.string().min(1),
]);
const licenseTypeFieldSchema = z.union([
  licenseTypeCodeSchema,
  z.string().min(1),
]);

export const licenseTypeSchema = z
  .object({
    code: optionalText,
    id: optionalText,
    nameEn: optionalText,
    nameAm: optionalText,
    name: optionalText,
    labelEn: optionalText,
    labelAm: optionalText,
  })
  .passthrough();

export const licenseApplicationSchema = z
  .object({
    id: z.string().min(1),
    organizationId: z.string().min(1),
    licenseType: licenseTypeFieldSchema.optional(),
    status: applicationStatusFieldSchema.optional(),
    facilityIds: z.array(z.string()).optional(),
    productIds: z.array(z.string()).optional(),
    createdAt: optionalText,
    updatedAt: optionalText,
    reason: optionalText,
  })
  .passthrough();

export const issuedLicenseSchema = z
  .object({
    id: z.string().min(1),
    organizationId: z.string().min(1),
    applicationId: optionalText,
    licenseType: licenseTypeFieldSchema.optional(),
    licenseNumber: optionalText,
    status: issuedStatusFieldSchema.optional(),
    issuedAt: optionalText,
    expiresAt: optionalText,
  })
  .passthrough();

export const createLicenseApplicationInputSchema = z.object({
  organizationId: z.string().min(1),
  licenseType: licenseTypeCodeSchema,
  facilityIds: z.array(z.string().min(1)).optional(),
  productIds: z.array(z.string().min(1)).optional(),
});

export const licenseReasonInputSchema = z.object({
  reason: optionalText,
});

export const attachLicenseApplicationDocumentsInputSchema = z.object({
  documents: z
    .array(
      z.object({
        objectId: z.string().min(1),
        documentType: licenseDocumentTypeSchema,
      }),
    )
    .min(1),
});

const optionalStatusQuery = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((value) => {
    if (value == null) return undefined;
    if (typeof value === "string" && value.trim() === "") return undefined;
    if (typeof value === "string") return value.trim().toUpperCase();
    return value;
  }, schema.optional());

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(LICENSE_LIST_LIMIT_MAX).optional());

const optionalView = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim().toLowerCase();
  return value;
}, licensesListViewSchema.optional());

export const listLicensesQuerySchema = z
  .object({
    organizationId: z.string().min(1).optional(),
    view: optionalView,
    status: z.string().optional(),
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query, ctx) => {
    const view = query.view ?? "applications";
    const rawStatus =
      typeof query.status === "string" && query.status.trim()
        ? query.status.trim().toUpperCase()
        : undefined;
    let status: string | undefined;
    if (rawStatus) {
      const parsed =
        view === "issued"
          ? issuedLicenseStatusSchema.safeParse(rawStatus)
          : licenseApplicationStatusSchema.safeParse(rawStatus);
      if (!parsed.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["status"],
          message: "Undocumented license list status",
        });
        return z.NEVER;
      }
      status = parsed.data;
    }
    const limit = query.limit ?? query.pageSize ?? LICENSE_LIST_LIMIT_DEFAULT;
    return {
      organizationId: query.organizationId,
      view,
      status,
      page: query.page ?? LICENSE_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export const listLicenseApplicationsQuerySchema = z
  .object({
    organizationId: z.string().min(1).optional(),
    status: optionalStatusQuery(licenseApplicationStatusSchema),
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const limit = query.limit ?? query.pageSize ?? LICENSE_LIST_LIMIT_DEFAULT;
    return {
      organizationId: query.organizationId,
      status: query.status,
      page: query.page ?? LICENSE_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export const listIssuedLicensesQuerySchema = z
  .object({
    organizationId: z.string().min(1).optional(),
    status: optionalStatusQuery(issuedLicenseStatusSchema),
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const limit = query.limit ?? query.pageSize ?? LICENSE_LIST_LIMIT_DEFAULT;
    return {
      organizationId: query.organizationId,
      status: query.status,
      page: query.page ?? LICENSE_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type LicenseApplicationStatusValue = z.infer<
  typeof licenseApplicationStatusSchema
>;
export type IssuedLicenseStatusValue = z.infer<typeof issuedLicenseStatusSchema>;
export type LicenseTypeCodeValue = z.infer<typeof licenseTypeCodeSchema>;
export type LicenseDocumentTypeValue = z.infer<typeof licenseDocumentTypeSchema>;
export type LicensesListViewValue = z.infer<typeof licensesListViewSchema>;
export type LicenseApplicationRecord = z.infer<typeof licenseApplicationSchema>;
export type IssuedLicenseRecord = z.infer<typeof issuedLicenseSchema>;
export type CreateLicenseApplicationInputValue = z.infer<
  typeof createLicenseApplicationInputSchema
>;
export type AttachLicenseApplicationDocumentsInputValue = z.infer<
  typeof attachLicenseApplicationDocumentsInputSchema
>;
export type ListLicensesQuery = z.infer<typeof listLicensesQuerySchema>;
export type ListLicenseApplicationsQuery = z.infer<
  typeof listLicenseApplicationsQuerySchema
>;
export type ListIssuedLicensesQuery = z.infer<
  typeof listIssuedLicensesQuerySchema
>;

export function parseLicenseApplication(input: unknown) {
  return licenseApplicationSchema.parse(input);
}

export function safeParseLicenseApplication(input: unknown) {
  return licenseApplicationSchema.safeParse(input);
}

export function parseIssuedLicense(input: unknown) {
  return issuedLicenseSchema.parse(input);
}

export function safeParseIssuedLicense(input: unknown) {
  return issuedLicenseSchema.safeParse(input);
}

export function parseCreateLicenseApplicationInput(input: unknown) {
  return createLicenseApplicationInputSchema.parse(input);
}

export function safeParseCreateLicenseApplicationInput(input: unknown) {
  return createLicenseApplicationInputSchema.safeParse(input);
}

export function parseAttachLicenseApplicationDocumentsInput(input: unknown) {
  return attachLicenseApplicationDocumentsInputSchema.parse(input);
}

export function safeParseAttachLicenseApplicationDocumentsInput(input: unknown) {
  return attachLicenseApplicationDocumentsInputSchema.safeParse(input);
}

export function parseListLicensesQuery(input: unknown) {
  return listLicensesQuerySchema.parse(input);
}

export function safeParseListLicensesQuery(input: unknown) {
  return listLicensesQuerySchema.safeParse(input);
}

export function parseListLicenseApplicationsQuery(input: unknown) {
  return listLicenseApplicationsQuerySchema.parse(input);
}

export function safeParseListLicenseApplicationsQuery(input: unknown) {
  return listLicenseApplicationsQuerySchema.safeParse(input);
}

export function parseListIssuedLicensesQuery(input: unknown) {
  return listIssuedLicensesQuerySchema.parse(input);
}

export function safeParseListIssuedLicensesQuery(input: unknown) {
  return listIssuedLicensesQuerySchema.safeParse(input);
}

export type LicensesListUrlQuery = {
  organizationId?: string;
  view: LicensesListViewValue;
  status?: LicenseApplicationStatusValue | IssuedLicenseStatusValue;
  page: number;
  pageSize: number;
};

const APPLICATION_STATUS_SET = new Set<string>(LICENSE_APPLICATION_STATUSES);
const ISSUED_STATUS_SET = new Set<string>(ISSUED_LICENSE_STATUSES);

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseLicensesListView(
  value?: string | null,
): LicensesListViewValue {
  return value === "issued" ? "issued" : "applications";
}

export function parseLicenseApplicationListStatus(
  value?: string | null,
): LicenseApplicationStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return APPLICATION_STATUS_SET.has(status)
    ? (status as LicenseApplicationStatusValue)
    : undefined;
}

export function parseIssuedLicenseListStatus(
  value?: string | null,
): IssuedLicenseStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return ISSUED_STATUS_SET.has(status)
    ? (status as IssuedLicenseStatusValue)
    : undefined;
}

export function licenseApplicationStatusFacetOptions(locale: Locale) {
  return LICENSE_APPLICATION_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
  }));
}

export function issuedLicenseStatusFacetOptions(locale: Locale) {
  return ISSUED_LICENSE_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
  }));
}

export function parseLicensesListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): LicensesListUrlQuery {
  const pagination = parseListPagination(searchParams);
  const view = parseLicensesListView(one(searchParams.view));
  const organizationId = one(searchParams.organizationId)?.trim() || undefined;
  const status =
    view === "issued"
      ? parseIssuedLicenseListStatus(one(searchParams.status))
      : parseLicenseApplicationListStatus(one(searchParams.status));

  return {
    organizationId,
    view,
    status,
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE || LICENSE_LIST_LIMIT_DEFAULT,
  };
}

