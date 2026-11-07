import type { AdminDashboardPayload } from "@/lib/api/types";

/** Tax home queue keys — docs/update 11/09-dashboards.md */
export const TAX_DASHBOARD_QUEUE_KEYS = [
  "kycReview",
  "registrationApproval",
  "productApproval",
  "licenseReview",
  "stampOrderReview",
  "stampReturnReview",
  "facilityApproval",
  "alerts",
  "cases",
  "inspections",
  "enforcement",
  "fieldAssignments",
  "citizenReports",
] as const;

const ORG_PRESENTATION_KEYS = new Set([
  "attention",
  "lateststamporders",
  "lateststampreturns",
  "stamporders",
  "stampreturns",
  "organization",
  "memberships",
  "generatedat",
  "asof",
  "timestamp",
]);

function compactKey(key: string) {
  return key.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export type OrganizationDashboardSlice = Record<string, unknown>;

/** One panel per active membership when the API returns `memberships[]`. */
export function organizationDashboardSlices(
  payload: AdminDashboardPayload,
): OrganizationDashboardSlice[] {
  const memberships = payload.memberships;
  if (Array.isArray(memberships) && memberships.length > 0) {
    return memberships.flatMap((row) => (isRecord(row) ? [row] : []));
  }
  return [payload];
}

export function organizationSliceForMetrics(slice: OrganizationDashboardSlice): AdminDashboardPayload {
  const next: AdminDashboardPayload = {};
  for (const [key, value] of Object.entries(slice)) {
    if (ORG_PRESENTATION_KEYS.has(compactKey(key))) continue;
    next[key] = value;
  }
  return next;
}

export function organizationIdentityPayload(
  slice: OrganizationDashboardSlice,
): Record<string, unknown> {
  if (isRecord(slice.organization)) {
    return slice.organization;
  }
  return slice;
}

export function taxDashboardNationalPayload(
  payload: AdminDashboardPayload,
): AdminDashboardPayload {
  const national = payload.national;
  if (isRecord(national)) {
    return { national };
  }
  return {};
}
