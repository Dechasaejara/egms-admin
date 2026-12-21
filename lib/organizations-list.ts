import { ORGANIZATION_TYPES, type OrganizationType } from "@/lib/api/types";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";
import { statusLabel, t, type Locale } from "@/lib/i18n";

/** Registration `status` values accepted by GET /organizations. */
export const ORGANIZATION_LIST_STATUSES = [
  "APPLICATION",
  "PENDING_VERIFICATION",
  "ACTIVE",
  "SUSPENDED",
  "CLOSED",
] as const;

/** OpenAPI CreateOrganizationDto / GET /organizations `organizationType`. */
export const ORGANIZATION_LIST_TYPES = ORGANIZATION_TYPES;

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
  }));
}

const ORGANIZATION_LIST_TYPE_SET = new Set<string>(ORGANIZATION_LIST_TYPES);

export function parseOrganizationListType(
  value?: string | null,
): OrganizationType | undefined {
  const type = value?.trim().toUpperCase();
  if (!type) return undefined;
  return ORGANIZATION_LIST_TYPE_SET.has(type)
    ? (type as OrganizationType)
    : undefined;
}

export function organizationTypeFacetOptions(locale: Locale) {
  return ORGANIZATION_LIST_TYPES.map((type) => ({
    value: type,
    label: statusLabel(locale, type),
  }));
}

/** KYC `kycStatus` values from egms-docs/02-organization-onboarding.md */
export const ORGANIZATION_LIST_KYC_STATUSES = [
  "NOT_STARTED",
  "PENDING",
  "VERIFIED",
  "REJECTED",
] as const;

export type OrganizationListKycStatus =
  (typeof ORGANIZATION_LIST_KYC_STATUSES)[number];

export function organizationListColumns(locale: Locale) {
  return [
    {
      id: "name",
      label: t(locale, "common.name"),
      width: "14rem",
      minWidth: "14rem",
    },
    {
      id: "code",
      label: t(locale, "uid.orgCode"),
      width: "12rem",
      minWidth: "12rem",
    },
    {
      id: "tin",
      label: t(locale, "common.tin"),
      width: "8.75rem",
      minWidth: "8.75rem",
    },
    {
      id: "type",
      label: t(locale, "common.type"),
      width: "9.5rem",
      minWidth: "9.5rem",
    },
    {
      id: "status",
      label: t(locale, "common.status"),
      width: "12.5rem",
      minWidth: "12.5rem",
    },
    {
      id: "kyc",
      label: t(locale, "orgs.kyc"),
      width: "9.5rem",
      minWidth: "9.5rem",
    },
  ];
}

export type OrganizationsListUrlQuery = {
  search?: string;
  status?: OrganizationListStatus;
  organizationType?: OrganizationType;
  page: number;
  pageSize: number;
};

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseOrganizationsListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): OrganizationsListUrlQuery {
  const pagination = parseListPagination(searchParams);
  const search = one(searchParams.q)?.trim() || undefined;
  const status = parseOrganizationListStatus(one(searchParams.status));
  const organizationType = parseOrganizationListType(
    one(searchParams.organizationType),
  );

  return {
    search,
    status,
    organizationType,
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE,
  };
}
