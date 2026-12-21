import "server-only";

import { apiPage } from "@/lib/api/client";
import {
  getOrganizationPayment,
  listAdminPayments,
  listOrganizationPayments,
  markPaymentPaid,
  runUsageInvoices,
} from "@/lib/api/payments";
import type { Paginated, PaymentIntent } from "@/lib/api/types";
import {
  listPaymentsQuerySchema,
  paymentIntentSchema,
  type ListPaymentsQuery,
} from "@/features/payments/schemas";

function logPaymentParseFailure(scope: string, error: unknown) {
  console.error(`Payment ${scope} failed schema parse`, error);
}

function keepPayment(scope: string, payment: PaymentIntent): PaymentIntent {
  const parsed = paymentIntentSchema.safeParse(payment);
  if (!parsed.success) {
    logPaymentParseFailure(scope, parsed.error.flatten());
  }
  return payment;
}

function paginateRows<T>(rows: T[], page: number, pageSize: number): Paginated<T> {
  const totalItems = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize) || 1);
  const currentPage = Math.min(Math.max(page, 1), totalPages);
  const start = (currentPage - 1) * pageSize;
  return {
    data: rows.slice(start, start + pageSize),
    pageInfo: {
      currentPage,
      pageSize,
      totalPages,
      totalItems,
      hasNextPage: currentPage < totalPages,
      hasPreviousPage: currentPage > 1,
    },
  };
}

function filterPayments(
  rows: PaymentIntent[],
  query: ListPaymentsQuery,
): PaymentIntent[] {
  return rows.filter((row) => {
    if (
      query.organizationId &&
      row.organizationId &&
      row.organizationId !== query.organizationId
    ) {
      return false;
    }
    if (query.status && (row.status ?? "").toUpperCase() !== query.status) {
      return false;
    }
    return true;
  });
}

/**
 * National list: GET `/admin/payments` with `page` + `limit`.
 * Org list: GET `/organizations/{organizationId}/payments` with `page` + `limit`.
 * `pageSize` is the UI alias; the wire query uses `limit`.
 */
export async function listPaymentsForFeature(
  token: string,
  filters: ListPaymentsQuery | Record<string, unknown> = {},
  options: { national?: boolean } = {},
): Promise<Paginated<PaymentIntent>> {
  const query = listPaymentsQuerySchema.parse(filters);
  const national = options.national === true;
  const path = national
    ? "/admin/payments"
    : query.organizationId
      ? `/organizations/${query.organizationId}/payments`
      : null;
  if (!path) {
    return paginateRows([], query.page, query.limit);
  }

  const page = await apiPage<PaymentIntent>(path, {
    token,
    query: {
      status: query.status,
      organizationId: national ? query.organizationId : undefined,
      page: query.page,
      limit: query.limit,
    },
  });
  const rows = filterPayments(page.data, query);
  const sliced =
    page.pageInfo.totalItems === page.data.length &&
    page.data.length > query.limit
      ? paginateRows(rows, query.page, query.limit)
      : { ...page, data: rows };
  return {
    ...sliced,
    data: sliced.data.map((row) => keepPayment("payment list row", row)),
  };
}

export async function getOrganizationPaymentForFeature(
  token: string,
  organizationId: string,
  id: string,
): Promise<PaymentIntent> {
  const payment = await getOrganizationPayment(token, organizationId, id);
  return keepPayment("payment detail", payment);
}

export async function findAdminPaymentForFeature(
  token: string,
  id: string,
): Promise<PaymentIntent | undefined> {
  const page = await apiPage<PaymentIntent>("/admin/payments", {
    token,
    query: { page: 1, limit: 100 },
  });
  const found = page.data.find((item) => item.id === id);
  if (found) return keepPayment("admin payment detail", found);

  const all = await listAdminPayments(token);
  const match = all.find((item) => item.id === id);
  return match ? keepPayment("admin payment detail", match) : undefined;
}

export {
  getOrganizationPayment,
  listAdminPayments,
  listOrganizationPayments,
  markPaymentPaid,
  runUsageInvoices,
};
