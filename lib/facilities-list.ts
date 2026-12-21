import { FACILITY_TYPES, type FacilityType } from "@/lib/api/types";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";
import { titleCase } from "@/lib/format";
import { statusLabel, type Locale } from "@/lib/i18n";

/**
 * Lifecycle values for GET `/facilities/organization/{id}` `status`.
 * Verified against `lib/api/facilities.ts` (status query) and `facilityActions`.
 * Unlike organization registration, facility workflow still treats DRAFT,
 * SUBMITTED, PENDING, and PENDING_APPROVAL as live pre-active states.
 */
export const FACILITY_LIST_STATUSES = [
  "APPLICATION",
  "DRAFT",
  "SUBMITTED",
  "PENDING",
  "PENDING_APPROVAL",
  "ACTIVE",
  "SUSPENDED",
  "CLOSED",
] as const;

export type FacilityListStatus = (typeof FACILITY_LIST_STATUSES)[number];

const FACILITY_LIST_STATUS_SET = new Set<string>(FACILITY_LIST_STATUSES);
const FACILITY_TYPE_SET = new Set<string>(FACILITY_TYPES);

export function parseFacilityListStatus(
  value?: string | null,
): FacilityListStatus | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return FACILITY_LIST_STATUS_SET.has(status)
    ? (status as FacilityListStatus)
    : undefined;
}

export function parseFacilityListType(
  value?: string | null,
): FacilityType | undefined {
  const type = value?.trim().toUpperCase();
  if (!type) return undefined;
  return FACILITY_TYPE_SET.has(type) ? (type as FacilityType) : undefined;
}

export function facilityStatusFacetOptions(locale: Locale) {
  return FACILITY_LIST_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
  }));
}

export function facilityTypeFacetOptions() {
  return FACILITY_TYPES.map((type) => ({
    value: type,
    label: titleCase(type),
    searchText: type,
  }));
}

export type FacilitiesListUrlQuery = {
  organizationId?: string;
  status?: FacilityListStatus;
  type?: FacilityType;
  page: number;
  pageSize: number;
};

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseFacilitiesListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): FacilitiesListUrlQuery {
  const pagination = parseListPagination(searchParams);
  const organizationId = one(searchParams.organizationId)?.trim() || undefined;

  return {
    organizationId,
    status: parseFacilityListStatus(one(searchParams.status)),
    type: parseFacilityListType(one(searchParams.type)),
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE,
  };
}
