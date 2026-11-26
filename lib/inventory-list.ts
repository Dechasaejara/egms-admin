import { statusLabel, type Locale } from "@/lib/i18n";

/** Values accepted by GET …/stamps `status`. */
export const STAMP_LIST_STATUSES = [
  "ISSUED",
  "ALLOCATED",
  "DELIVERED",
  "AFFIXED",
  "ACTIVATED",
  "IN_MARKET",
  "QUARANTINED",
  "RECALLED",
  "SEIZED",
  "DESTROYED",
  "REVOKED",
  "CANCELLED",
  "PULLED",
] as const;

export type StampListStatus = (typeof STAMP_LIST_STATUSES)[number];

const STAMP_LIST_STATUS_SET = new Set<string>(STAMP_LIST_STATUSES);

export function parseStampListStatus(
  value?: string | null,
): StampListStatus | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return STAMP_LIST_STATUS_SET.has(status)
    ? (status as StampListStatus)
    : undefined;
}

export function stampStatusFacetOptions(locale: Locale) {
  return STAMP_LIST_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
    searchText: [status, statusLabel(locale, status)].join(" "),
  }));
}

/** Values accepted by GET …/stamp-returns `status`. */
export const STAMP_RETURN_LIST_STATUSES = [
  "RETURN_REQUESTED",
  "RETURNED",
  "REJECTED",
  "CANCELLED",
] as const;

export type StampReturnListStatus = (typeof STAMP_RETURN_LIST_STATUSES)[number];

const STAMP_RETURN_LIST_STATUS_SET = new Set<string>(STAMP_RETURN_LIST_STATUSES);

export function parseStampReturnListStatus(
  value?: string | null,
): StampReturnListStatus | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return STAMP_RETURN_LIST_STATUS_SET.has(status)
    ? (status as StampReturnListStatus)
    : undefined;
}

export function stampReturnStatusFacetOptions(locale: Locale) {
  return STAMP_RETURN_LIST_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
    searchText: [status, statusLabel(locale, status)].join(" "),
  }));
}
