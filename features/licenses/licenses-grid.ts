import type { IssuedLicense, LicenseApplication } from "@/lib/api/types";
import { licenseTypeLabel, type Locale } from "@/lib/i18n";

export function licenseApplicationSearch(
  locale: Locale,
  item: LicenseApplication,
  orgName?: { en?: string; am?: string },
) {
  return [
    item.id,
    item.organizationId,
    orgName?.en,
    orgName?.am,
    item.licenseType,
    item.licenseType ? licenseTypeLabel(locale, item.licenseType) : "",
    item.status,
    item.reason,
    ...(item.facilityIds ?? []),
    ...(item.productIds ?? []),
  ]
    .filter(Boolean)
    .join(" ");
}

export function licenseApplicationSort(
  locale: Locale,
  item: LicenseApplication,
  orgName?: string,
) {
  return {
    application: item.id,
    organization: orgName ?? item.organizationId,
    type: item.licenseType ? licenseTypeLabel(locale, item.licenseType) : "",
    facilities: item.facilityIds?.length ?? 0,
    products: item.productIds?.length ?? 0,
    created: item.createdAt ?? "",
    updated: item.updatedAt ?? "",
    status: item.status ?? "",
  };
}

export function issuedLicenseSearch(
  locale: Locale,
  item: IssuedLicense,
  orgName?: { en?: string; am?: string },
) {
  return [
    item.id,
    item.licenseNumber,
    item.organizationId,
    orgName?.en,
    orgName?.am,
    item.licenseType,
    item.licenseType ? licenseTypeLabel(locale, item.licenseType) : "",
    item.applicationId,
    item.status,
    item.issuedAt,
    item.expiresAt,
  ]
    .filter(Boolean)
    .join(" ");
}

export function issuedLicenseSort(
  locale: Locale,
  item: IssuedLicense,
  orgName?: string,
) {
  return {
    license: item.licenseNumber ?? item.id,
    organization: orgName ?? item.organizationId,
    type: item.licenseType ? licenseTypeLabel(locale, item.licenseType) : "",
    application: item.applicationId ?? "",
    issued: item.issuedAt ?? "",
    expires: item.expiresAt ?? "",
    status: item.status ?? "",
  };
}

export function uniqueLicenseTypes(
  applications: LicenseApplication[],
  licenses: IssuedLicense[],
) {
  return [
    ...new Set(
      [...applications, ...licenses]
        .map((row) => row.licenseType)
        .filter((value): value is string => Boolean(value)),
    ),
  ].sort();
}

export function linkedRecordCount(ids?: string[]) {
  return ids?.length ? String(ids.length) : "—";
}
