import {
  PAYMENT_LIST_STATUSES,
  PAYMENTS_LIST_LIMIT_DEFAULT,
  type PaymentListStatusValue,
} from "@/features/payments/schemas";
import { statusLabel, type Locale } from "@/lib/i18n";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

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
