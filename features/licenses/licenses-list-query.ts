import {
  ISSUED_LICENSE_STATUSES,
  LICENSE_APPLICATION_STATUSES,
  LICENSE_LIST_LIMIT_DEFAULT,
  type IssuedLicenseStatusValue,
  type LicenseApplicationStatusValue,
  type LicensesListViewValue,
} from "@/features/licenses/schemas";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";
import { statusLabel, type Locale } from "@/lib/i18n";

export type LicensesListUrlQuery = {
  organizationId?: string;
  view: LicensesListViewValue;
  status?: LicenseApplicationStatusValue | IssuedLicenseStatusValue;
  page: number;
  pageSize: number;
};

const APPLICATION_STATUS_SET = new Set<string>(LICENSE_APPLICATION_STATUSES);
const ISSUED_STATUS_SET = new Set<string>(ISSUED_LICENSE_STATUSES);

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseLicensesListView(
  value?: string | null,
): LicensesListViewValue {
  return value === "issued" ? "issued" : "applications";
}

export function parseLicenseApplicationListStatus(
  value?: string | null,
): LicenseApplicationStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return APPLICATION_STATUS_SET.has(status)
    ? (status as LicenseApplicationStatusValue)
    : undefined;
}

export function parseIssuedLicenseListStatus(
  value?: string | null,
): IssuedLicenseStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return ISSUED_STATUS_SET.has(status)
    ? (status as IssuedLicenseStatusValue)
    : undefined;
}

export function licenseApplicationStatusFacetOptions(locale: Locale) {
  return LICENSE_APPLICATION_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
  }));
}

export function issuedLicenseStatusFacetOptions(locale: Locale) {
  return ISSUED_LICENSE_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
  }));
}

export function parseLicensesListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): LicensesListUrlQuery {
  const pagination = parseListPagination(searchParams);
  const view = parseLicensesListView(one(searchParams.view));
  const organizationId = one(searchParams.organizationId)?.trim() || undefined;
  const status =
    view === "issued"
      ? parseIssuedLicenseListStatus(one(searchParams.status))
      : parseLicenseApplicationListStatus(one(searchParams.status));

  return {
    organizationId,
    view,
    status,
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE || LICENSE_LIST_LIMIT_DEFAULT,
  };
}
