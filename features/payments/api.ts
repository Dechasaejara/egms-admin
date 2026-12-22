import "server-only";
import { apiListAll, apiPage, apiRequest } from "@/lib/api/client";
import { listPaymentsQuerySchema, paymentIntentSchema, type ListPaymentsQuery } from "@/features/payments/schemas";
import type { Paginated, PaymentIntent, UsageInvoiceRun } from "@/lib/api/types";

export function listOrganizationPayments(token: string, organizationId: string) {
  return apiListAll<PaymentIntent>(`/organizations/${organizationId}/payments`, {
    token,
  });
}

export function listAdminPayments(
  token: string,
  filters: { status?: string; organizationId?: string } = {},
) {
  return apiListAll<PaymentIntent>("/admin/payments", { token, query: filters });
}

export function getOrganizationPayment(
  token: string,
  organizationId: string,
  id: string,
) {
  return apiRequest<PaymentIntent>(
    `/organizations/${organizationId}/payments/${id}`,
    { token },
  );
}

export function runUsageInvoices(token: string) {
  return apiRequest<UsageInvoiceRun>("/admin/payments/usage-invoices/run", {
    method: "POST",
    token,
  });
}

export function markPaymentPaid(
  token: string,
  id: string,
  input: { provider: string; providerReference: string; notes?: string },
) {
  return apiRequest<PaymentIntent>(`/admin/payments/${id}/mark-paid`, {
    method: "POST",
    token,
    body: input,
  });
}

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

/**
 * National list: GET `/admin/payments` with `page` + `limit`.
 * Org list: GET `/organizations/{organizationId}/payments` with `page` + `limit`.
 * `pageSize` is the UI alias; the wire query uses `limit`.
 * `status` and national `organizationId` are forwarded as query params and
 * never re-filtered locally. Unpaged array payloads are sliced locally.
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
  const sliced =
    page.pageInfo.totalItems === page.data.length &&
    page.data.length > query.limit
      ? paginateRows(page.data, query.page, query.limit)
      : page;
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

