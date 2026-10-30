import "server-only";
import { apiListAll, apiRequest } from "@/lib/api/client";
import type { PaymentIntent, UsageInvoiceRun } from "@/lib/api/types";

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
