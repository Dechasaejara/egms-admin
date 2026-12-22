import { z } from "zod";
import { statusLabel, type Locale } from "@/lib/i18n";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

/**
 * Sibling `egms-docs` was unavailable. Values follow `lib/api/payments.ts`,
 * `lib/api/types.ts` `PaymentIntent`, live `/payments` payable statuses, and
 * i18n `status.SUCCESSFUL` (Paid).
 */
export const PAYMENT_LIST_STATUSES = [
  "PENDING",
  "PROCESSING",
  "FAILED",
  "SUCCESSFUL",
] as const;

export const PAYMENT_PAYABLE_STATUSES = [
  "PENDING",
  "PROCESSING",
  "FAILED",
] as const;

export const PAYMENT_MARK_PAID_PROVIDER = "BANK_TRANSFER" as const;

export const PAYMENTS_LIST_PAGE_DEFAULT = 1;
export const PAYMENTS_LIST_LIMIT_DEFAULT = 20;
export const PAYMENTS_LIST_LIMIT_MAX = 100;

export const PAYMENTS_PERMISSIONS = {
  read: "payment:read",
  manage: "payment:manage",
  runInvoices: "admin:system", // pragma: allowlist secret
} as const;

export const paymentListStatusSchema = z.enum(PAYMENT_LIST_STATUSES);
export const paymentPayableStatusSchema = z.enum(PAYMENT_PAYABLE_STATUSES);

const optionalText = z.string().optional();
const optionalNullableText = z.string().nullable().optional();
const optionalAmount = z.union([z.number(), z.string()]).optional();

export const paymentLineSchema = z
  .object({
    productId: optionalText,
    stampCount: z.number().optional(),
    unitPrice: optionalAmount,
    amount: optionalAmount,
  })
  .passthrough();

export const paymentIntentSchema = z
  .object({
    id: z.string().min(1),
    organizationId: optionalText,
    amount: optionalAmount,
    currency: optionalText,
    status: optionalText,
    provider: optionalText,
    providerReference: optionalNullableText,
    notes: optionalNullableText,
    createdAt: optionalText,
    metadata: z
      .object({
        stampCount: z.number().optional(),
        periodKey: optionalText,
        periodStart: optionalText,
        periodEnd: optionalText,
        cadence: optionalText,
        lines: z.array(paymentLineSchema).optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

export const markPaymentPaidInputSchema = z.object({
  provider: z.literal(PAYMENT_MARK_PAID_PROVIDER),
  providerReference: z.string().min(1),
  notes: optionalText,
});

const optionalSearchQuery = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim();
  return value;
}, z.string().min(1).optional());

const optionalStatusQuery = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim().toUpperCase();
  return value;
}, paymentListStatusSchema.optional());

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(PAYMENTS_LIST_LIMIT_MAX).optional());

export const listPaymentsQuerySchema = z
  .object({
    organizationId: optionalSearchQuery,
    status: optionalStatusQuery,
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const limit = query.limit ?? query.pageSize ?? PAYMENTS_LIST_LIMIT_DEFAULT;
    return {
      organizationId: query.organizationId,
      status: query.status,
      page: query.page ?? PAYMENTS_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type PaymentListStatusValue = z.infer<typeof paymentListStatusSchema>;
export type PaymentPayableStatusValue = z.infer<
  typeof paymentPayableStatusSchema
>;
export type PaymentIntentRecord = z.infer<typeof paymentIntentSchema>;
export type MarkPaymentPaidInputValue = z.infer<
  typeof markPaymentPaidInputSchema
>;
export type ListPaymentsQuery = z.infer<typeof listPaymentsQuerySchema>;

export function parsePaymentIntent(input: unknown) {
  return paymentIntentSchema.parse(input);
}

export function safeParsePaymentIntent(input: unknown) {
  return paymentIntentSchema.safeParse(input);
}

export function parseMarkPaymentPaidInput(input: unknown) {
  return markPaymentPaidInputSchema.parse(input);
}

export function safeParseMarkPaymentPaidInput(input: unknown) {
  return markPaymentPaidInputSchema.safeParse(input);
}

export function parseListPaymentsQuery(input: unknown) {
  return listPaymentsQuerySchema.parse(input);
}

export function safeParseListPaymentsQuery(input: unknown) {
  return listPaymentsQuerySchema.safeParse(input);
}

export function isPayablePaymentStatus(status?: string | null) {
  const value = status?.trim().toUpperCase();
  return Boolean(
    value && (PAYMENT_PAYABLE_STATUSES as readonly string[]).includes(value),
  );
}

export type PaymentsListUrlQuery = {
  organizationId?: string;
  status?: PaymentListStatusValue;
  page: number;
  pageSize: number;
};

const STATUS_SET = new Set<string>(PAYMENT_LIST_STATUSES);

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parsePaymentListStatus(
  value?: string | null,
): PaymentListStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return STATUS_SET.has(status)
    ? (status as PaymentListStatusValue)
    : undefined;
}

export function paymentStatusFacetOptions(locale: Locale) {
  return PAYMENT_LIST_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
  }));
}

export function parsePaymentsListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): PaymentsListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    organizationId: one(searchParams.organizationId)?.trim() || undefined,
    status: parsePaymentListStatus(one(searchParams.status)),
    page: pagination.page,
    pageSize:
      pagination.pageSize || DEFAULT_PAGE_SIZE || PAYMENTS_LIST_LIMIT_DEFAULT,
  };
}

