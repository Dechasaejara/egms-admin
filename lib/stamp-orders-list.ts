import { statusLabel, type Locale } from "@/lib/i18n";

/** Values accepted by GET …/stamp-orders `status`. */
export const STAMP_ORDER_LIST_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "PAYMENT_VERIFIED",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
] as const;

export type StampOrderListStatus = (typeof STAMP_ORDER_LIST_STATUSES)[number];

const STAMP_ORDER_LIST_STATUS_SET = new Set<string>(STAMP_ORDER_LIST_STATUSES);

export function parseStampOrderListStatus(
  value?: string | null,
): StampOrderListStatus | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return STAMP_ORDER_LIST_STATUS_SET.has(status)
    ? (status as StampOrderListStatus)
    : undefined;
}

export function stampOrderStatusFacetOptions(locale: Locale) {
  return STAMP_ORDER_LIST_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
    searchText: [status, statusLabel(locale, status)].join(" "),
  }));
}
