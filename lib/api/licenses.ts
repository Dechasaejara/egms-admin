import "server-only";
import { cache } from "react";
import { apiList, apiRequest, asReasonBody } from "@/lib/api/client";
import type {
  IssuedLicense,
  LicenseApplication,
  LicenseType,
} from "@/lib/api/types";

export const listLicenseTypes = cache(async function listLicenseTypes(
  token: string,
) {
  return apiList<LicenseType>("/licenses/types", { token });
});

export function createLicenseApplication(
  token: string,
  input: {
    organizationId: string;
    licenseType: string;
    facilityIds?: string[];
    productIds?: string[];
  },
) {
  return apiRequest<LicenseApplication>("/license-applications", {
    method: "POST",
    token,
    body: input,
  });
}

const NO_APP_FILTERS: { status?: string } = {};

export function listLicenseApplications(
  token: string,
  organizationId: string,
  filters: { status?: string } = NO_APP_FILTERS,
) {
  return listLicenseApplicationsCached(
    token,
    organizationId,
    filters.status ?? "",
  );
}

const listLicenseApplicationsCached = cache(
  async (token: string, organizationId: string, status: string) =>
    apiList<LicenseApplication>(
      `/organizations/${organizationId}/license-applications`,
      { token, query: { status: status || undefined } },
    ),
);

export const getLicenseApplication = cache(
  async function getLicenseApplication(token: string, id: string) {
    return apiRequest<LicenseApplication>(`/license-applications/${id}`, {
      token,
    });
  },
);

export function submitLicenseApplication(token: string, id: string) {
  return apiRequest<LicenseApplication>(`/license-applications/${id}/submit`, {
    method: "POST",
    token,
  });
}

export function reviewLicenseApplication(
  token: string,
  id: string,
  reason?: string,
) {
  return apiRequest<LicenseApplication>(`/license-applications/${id}/review`, {
    method: "POST",
    token,
    body: asReasonBody(reason),
  });
}

export function approveLicenseApplication(
  token: string,
  id: string,
  reason?: string,
) {
  return apiRequest<LicenseApplication>(`/license-applications/${id}/approve`, {
    method: "POST",
    token,
    body: asReasonBody(reason),
  });
}

export function rejectLicenseApplication(
  token: string,
  id: string,
  reason?: string,
) {
  return apiRequest<LicenseApplication>(`/license-applications/${id}/reject`, {
    method: "POST",
    token,
    body: asReasonBody(reason),
  });
}

export function withdrawLicenseApplication(
  token: string,
  id: string,
  reason?: string,
) {
  return apiRequest<LicenseApplication>(
    `/license-applications/${id}/withdraw`,
    { method: "POST", token, body: asReasonBody(reason) },
  );
}

const NO_LICENSE_FILTERS: { status?: string } = {};

export function listLicenses(
  token: string,
  organizationId: string,
  filters: { status?: string } = NO_LICENSE_FILTERS,
) {
  return listLicensesCached(token, organizationId, filters.status ?? "");
}

const listLicensesCached = cache(
  async (token: string, organizationId: string, status: string) =>
    apiList<IssuedLicense>(`/organizations/${organizationId}/licenses`, {
      token,
      query: { status: status || undefined },
    }),
);

export const getLicense = cache(async function getLicense(
  token: string,
  id: string,
) {
  return apiRequest<IssuedLicense>(`/licenses/${id}`, { token });
});

export function renewLicense(token: string, id: string) {
  return apiRequest<LicenseApplication>(`/licenses/${id}/renew`, {
    method: "POST",
    token,
  });
}

export function suspendLicense(token: string, id: string, reason?: string) {
  return apiRequest<IssuedLicense>(`/licenses/${id}/suspend`, {
    method: "POST",
    token,
    body: asReasonBody(reason),
  });
}

export function revokeLicense(token: string, id: string, reason?: string) {
  return apiRequest<IssuedLicense>(`/licenses/${id}/revoke`, {
    method: "POST",
    token,
    body: asReasonBody(reason),
  });
}
