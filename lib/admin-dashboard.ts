import type { AdminDashboardPayload } from "@/lib/api/types";
import {
  mergeGatewayHealth,
  normalizeAdminDashboard as normalizeDashboardTree,
  type DashboardModel,
} from "@/lib/dashboard";

const TAX_DASHBOARD_KEYS = new Set([
  "attention",
  "national",
  "kycreview",
  "registrationapproval",
  "productapproval",
  "licensereview",
  "stamporderreview",
  "stampreturnreview",
  "facilityapproval",
  "alerts",
  "cases",
  "inspections",
  "enforcement",
  "fieldassignments",
  "citizenreports",
  "kycreviewqueue",
  "queues",
]);

function compactKey(key: string) {
  return key.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

function isTaxDashboardKey(key: string) {
  const compact = compactKey(key);
  return TAX_DASHBOARD_KEYS.has(compact) || compact.includes("taxqueue");
}

function stripTaxDashboardPayload(payload: AdminDashboardPayload): AdminDashboardPayload {
  const next: AdminDashboardPayload = {};
  for (const [key, value] of Object.entries(payload)) {
    if (isTaxDashboardKey(key)) continue;
    next[key] = value;
  }
  return next;
}

export function normalizeAdminDashboard(payload: AdminDashboardPayload): DashboardModel {
  return normalizeDashboardTree(stripTaxDashboardPayload(payload));
}

export { mergeGatewayHealth };

export type AdminDashboardExtras = {
  activeSessions?: number;
  failedBatches: AdminDashboardPayload["failedBatches"];
  recentUidPolicies: AdminDashboardPayload["recentUidPolicies"];
  auditEvents?: Record<string, unknown>;
};

export function adminDashboardExtras(payload: AdminDashboardPayload): AdminDashboardExtras {
  return {
    activeSessions:
      typeof payload.activeSessions === "number" ? payload.activeSessions : undefined,
    failedBatches: Array.isArray(payload.failedBatches) ? payload.failedBatches : [],
    recentUidPolicies: Array.isArray(payload.recentUidPolicies)
      ? payload.recentUidPolicies
      : [],
    auditEvents:
      payload.auditEvents && typeof payload.auditEvents === "object"
        ? (payload.auditEvents as Record<string, unknown>)
        : undefined,
  };
}
