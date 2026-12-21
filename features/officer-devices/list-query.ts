import {
  OFFICER_DEVICE_LIST_LIMIT_DEFAULT,
  OFFICER_DEVICE_TRUST_STATUSES,
  type OfficerDeviceTrustStatusValue,
} from "@/features/officer-devices/schemas";
import { statusLabel, type Locale } from "@/lib/i18n";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

export type OfficerDevicesListUrlQuery = {
  officerId?: string;
  trustStatus?: OfficerDeviceTrustStatusValue;
  page: number;
  pageSize: number;
};

const TRUST_STATUS_SET = new Set<string>(OFFICER_DEVICE_TRUST_STATUSES);

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseOfficerDeviceTrustStatus(
  value?: string | null,
): OfficerDeviceTrustStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return TRUST_STATUS_SET.has(status)
    ? (status as OfficerDeviceTrustStatusValue)
    : undefined;
}

export function officerDeviceTrustFacetOptions(locale: Locale) {
  return OFFICER_DEVICE_TRUST_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
  }));
}

export function parseOfficerDevicesListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): OfficerDevicesListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    officerId: one(searchParams.officerId)?.trim() || undefined,
    trustStatus: parseOfficerDeviceTrustStatus(one(searchParams.trustStatus)),
    page: pagination.page,
    pageSize:
      pagination.pageSize || DEFAULT_PAGE_SIZE || OFFICER_DEVICE_LIST_LIMIT_DEFAULT,
  };
}
