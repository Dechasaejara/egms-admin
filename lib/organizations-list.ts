import { statusLabel, type Locale } from "@/lib/i18n";

/**
 * Lifecycle values accepted by GET /organizations `status`.
 * Must match gateway Prisma `OrganizationStatus` — invalid values 500 the list
 * (e.g. REGISTERED / PENDING / VERIFIED are not enum members).
 */
export const ORGANIZATION_LIST_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "PENDING_KYC",
  "KYC_SUBMITTED",
  "KYC_VERIFIED",
  "PENDING_APPROVAL",
  "ACTIVE",
  "SUSPENDED",
  "REJECTED",
  "CLOSED",
] as const;

export type OrganizationListStatus = (typeof ORGANIZATION_LIST_STATUSES)[number];

const ORGANIZATION_LIST_STATUS_SET = new Set<string>(ORGANIZATION_LIST_STATUSES);

/** URL/toolbar status → API value, or undefined when missing/unknown (do not call gateway). */
export function parseOrganizationListStatus(
  value?: string | null,
): OrganizationListStatus | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return ORGANIZATION_LIST_STATUS_SET.has(status)
    ? (status as OrganizationListStatus)
    : undefined;
}

export function organizationStatusFacetOptions(locale: Locale) {
  return ORGANIZATION_LIST_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
    searchText: [status, statusLabel(locale, status)].join(" "),
  }));
}
