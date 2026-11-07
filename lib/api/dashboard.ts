import "server-only";
import { apiRequest } from "@/lib/api/client";
import type { AdminDashboard } from "@/lib/api/types";

export function getAdminDashboard(token: string) {
  return apiRequest<AdminDashboard>("/dashboard/admin", { token });
}

/** Org portal (egms-org) — not used in egms-admin shell. */
export function getOrganizationDashboard(token: string) {
  return apiRequest<AdminDashboard>("/dashboard/organization", { token });
}

/** Tax portal (egms-tax) — not used in egms-admin shell. */
export function getTaxDashboard(token: string) {
  return apiRequest<AdminDashboard>("/dashboard/tax", { token });
}

export function getTaxDashboardAnalytics(token: string) {
  return apiRequest<AdminDashboard>("/dashboard/tax/analytics", { token });
}
