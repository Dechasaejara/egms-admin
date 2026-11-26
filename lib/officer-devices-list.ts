import { statusLabel, type Locale } from "@/lib/i18n";

/** Values accepted by GET /officer-devices `trustStatus`. */
export const OFFICER_DEVICE_TRUST_STATUSES = [
  "UNKNOWN",
  "TRUSTED",
  "REVOKED",
] as const;

export type OfficerDeviceTrustStatus =
  (typeof OFFICER_DEVICE_TRUST_STATUSES)[number];

const OFFICER_DEVICE_TRUST_STATUS_SET = new Set<string>(
  OFFICER_DEVICE_TRUST_STATUSES,
);

export function parseOfficerDeviceTrustStatus(
  value?: string | null,
): OfficerDeviceTrustStatus | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return OFFICER_DEVICE_TRUST_STATUS_SET.has(status)
    ? (status as OfficerDeviceTrustStatus)
    : undefined;
}

export function officerDeviceTrustFacetOptions(locale: Locale) {
  return OFFICER_DEVICE_TRUST_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
    searchText: [status, statusLabel(locale, status)].join(" "),
  }));
}
