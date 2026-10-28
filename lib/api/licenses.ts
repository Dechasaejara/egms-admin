import "server-only";
import { cache } from "react";
import { apiList, apiRequest, asReasonBody } from "@/lib/api/client";
import type {
  IssuedLicense,
  LicenseApplication,
  LicenseType,
} from "@/lib/api/types";
import { LICENSE_TYPE_CODES } from "@/lib/api/types";

function defaultLicenseTypes(): LicenseType[] {
  return LICENSE_TYPE_CODES.map((code) => ({ code }));
}

function normalizeLicenseType(raw: unknown): LicenseType | null {
  if (typeof raw === "string") {
    const code = raw.trim();
    return code ? { code } : null;
  }
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const code = String(
    item.code ?? item.type ?? item.licenseType ?? item.value ?? item.id ?? "",
  ).trim();
  if (!code) return null;
  return {
    code,
    id: item.id ? String(item.id) : undefined,
    nameEn: pickString(item.nameEn, item.labelEn, item.name),
    nameAm: pickString(item.nameAm, item.labelAm),
    name: pickString(item.name),
    labelEn: pickString(item.labelEn),
    labelAm: pickString(item.labelAm),
  };
}

function pickString(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

function normalizeLicenseTypesPayload(raw: unknown): LicenseType[] {
  if (Array.isArray(raw)) {
    const seen = new Set<string>();
    return raw
      .map(normalizeLicenseType)
      .filter((type): type is LicenseType => Boolean(type?.code))
      .filter((type) => {
        const code = type.code!;
        if (seen.has(code)) return false;
        seen.add(code);
        return true;
      });
  }
  if (!raw || typeof raw !== "object") return [];
  const record = raw as Record<string, unknown>;
  if (Array.isArray(record.data)) return normalizeLicenseTypesPayload(record.data);
  if (Array.isArray(record.types)) return normalizeLicenseTypesPayload(record.types);
  if (Array.isArray(record.items)) return normalizeLicenseTypesPayload(record.items);
  return [];
}

export const listLicenseTypes = cache(async function listLicenseTypes(
  token: string,
) {
  const raw = await apiRequest<unknown>("/licenses/types", { token });
  const normalized = normalizeLicenseTypesPayload(raw);
  return normalized.length ? normalized : defaultLicenseTypes();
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

export function attachLicenseApplicationDocuments(
  token: string,
  id: string,
  input: {
    documents: Array<{ objectId: string; documentType: string }>;
  },
) {
  return apiRequest<LicenseApplication>(`/license-applications/${id}/documents`, {
    method: "POST",
    token,
    body: input,
  });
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
