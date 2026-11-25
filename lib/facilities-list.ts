import { FACILITY_TYPES } from "@/lib/api/types";
import { titleCase } from "@/lib/format";
import { statusLabel, type Locale } from "@/lib/i18n";

/** Lifecycle values for GET `/facilities/organization/{id}` `status`. */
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

export function facilityStatusFacetOptions(locale: Locale) {
  return FACILITY_LIST_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
    searchText: [status, statusLabel(locale, status)].join(" "),
  }));
}

export function facilityTypeFacetOptions() {
  return FACILITY_TYPES.map((type) => ({
    value: type,
    label: titleCase(type),
    searchText: type,
  }));
}