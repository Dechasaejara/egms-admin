import "server-only";
import { cache } from "react";
import { apiListAll, apiPage, apiRequest } from "@/lib/api/client";
import type {
  Organization,
  OrganizationMember,
  OrganizationMemberStatus,
  OrganizationType,
} from "@/lib/api/types";

export type CreateOrganizationInput = {
  organizationType: OrganizationType;
  legalNameEn: string;
  legalNameAm: string;
  tin: string;
  tradeNameEn?: string;
  tradeNameAm?: string;
  registrationNumber?: string;
  regionId?: string;
  zoneId?: string;
  woredaId?: string;
  kebeleId?: string;
  website?: string;
  contactEmail?: string;
  contactPhone?: string;
};

export type UpdateOrganizationInput = {
  legalNameEn?: string;
  legalNameAm?: string;
  tradeNameEn?: string;
  tradeNameAm?: string;
  website?: string;
  contactEmail?: string;
  contactPhone?: string;
};

export type CreateOrganizationMemberInput = {
  username: string;
  firstName: string;
  lastName: string;
  roleCode: string;
  email?: string;
  phone?: string;
  middleName?: string;
};

export function createOrganization(
  token: string,
  input: CreateOrganizationInput,
) {
  return apiRequest<Organization>("/organizations", {
    method: "POST",
    token,
    body: input,
  });
}

const NO_ORG_FILTERS: {
  search?: string;
  status?: string;
  organizationType?: string;
  page?: number;
  pageSize?: number;
} = {};

export const listOrganizations = cache(async function listOrganizations(
  token: string,
  filters: {
    search?: string;
    status?: string;
    organizationType?: string;
    page?: number;
    pageSize?: number;
  } = NO_ORG_FILTERS,
) {
  return apiListAll<Organization>("/organizations", {
    token,
    query: filters,
  });
});

/** One page for the header scope control — avoids apiListAll on every navigation. */
export const HEADER_ORGANIZATION_PAGE_SIZE = 100;

export async function listOrganizationsForHeader(token: string) {
  const page = await apiPage<Organization>("/organizations", {
    token,
    query: { page: 1, pageSize: HEADER_ORGANIZATION_PAGE_SIZE },
  });
  return page.data;
}

/** Scope dropdowns and org labels — one page, not apiListAll. */
export const listOrganizationsForScopePicker = cache(async function listOrganizationsForScopePicker(
  token: string,
) {
  return listOrganizationsForHeader(token);
});

export function listOrganizationsPage(
  token: string,
  filters: {
    search?: string;
    status?: string;
    organizationType?: string;
    page?: number;
    pageSize?: number;
  } = {},
) {
  return apiPage<Organization>("/organizations", {
    token,
    query: filters,
  });
}

export const getOrganization = cache(async function getOrganization(
  token: string,
  id: string,
) {
  return apiRequest<Organization>(`/organizations/${id}`, { token });
});

export function updateOrganization(
  token: string,
  id: string,
  input: UpdateOrganizationInput,
) {
  return apiRequest<Organization>(`/organizations/${id}`, {
    method: "PUT",
    token,
    body: input,
  });
}

export function submitOrganization(token: string, id: string) {
  return apiRequest<Organization>(`/organizations/${id}/submit`, {
    method: "POST",
    token,
  });
}

export function submitOrganizationKyc(token: string, id: string) {
  return apiRequest<Organization>(`/organizations/${id}/kyc/submit`, {
    method: "POST",
    token,
  });
}

export function verifyOrganizationKyc(
  token: string,
  id: string,
  input: { notes?: string; provider?: string } = {},
) {
  return apiRequest<Organization>(`/organizations/${id}/kyc/verify`, {
    method: "POST",
    token,
    body: input,
  });
}

export function rejectOrganizationKyc(
  token: string,
  id: string,
  input: { notes?: string; provider?: string } = {},
) {
  return apiRequest<Organization>(`/organizations/${id}/kyc/reject`, {
    method: "POST",
    token,
    body: input,
  });
}

export function approveOrganization(token: string, id: string) {
  return apiRequest<Organization>(`/organizations/${id}/approve`, {
    method: "POST",
    token,
  });
}

export function suspendOrganization(token: string, id: string) {
  return apiRequest<Organization>(`/organizations/${id}/suspend`, {
    method: "POST",
    token,
  });
}

export function reactivateOrganization(token: string, id: string) {
  return apiRequest<Organization>(`/organizations/${id}/reactivate`, {
    method: "POST",
    token,
  });
}

export function closeOrganization(token: string, id: string) {
  return apiRequest<Organization>(`/organizations/${id}/close`, {
    method: "POST",
    token,
  });
}

export function getOrganizationByTin(token: string, tin: string) {
  return apiRequest<Organization>(
    `/organizations/tin/${encodeURIComponent(tin)}`,
    { token },
  );
}

export type AssignableRole = {
  id: string;
  code: string;
  name: string;
  description?: string;
  isOrganizational?: boolean;
};

export function listAssignableMemberRoles(token: string, organizationId: string) {
  return apiListAll<AssignableRole>(
    `/organizations/${organizationId}/members/assignable-roles`,
    { token },
  );
}

export function listOrganizationMembers(token: string, organizationId: string) {
  return apiListAll<OrganizationMember>(
    `/organizations/${organizationId}/members`,
    { token },
  );
}

export function getOrganizationTypes(token?: string) {
  return apiRequest<OrganizationType[]>("/organizations/types", { token });
}

export function inviteOrganizationMember(
  token: string,
  organizationId: string,
  input: CreateOrganizationMemberInput,
) {
  return apiRequest<OrganizationMember>(
    `/organizations/${organizationId}/members`,
    { method: "POST", token, body: input },
  );
}

export function activateOrganizationMember(
  token: string,
  organizationId: string,
  membershipId: string,
) {
  return apiRequest<OrganizationMember>(
    `/organizations/${organizationId}/members/${membershipId}/activate`,
    { method: "POST", token },
  );
}

export function updateOrganizationMember(
  token: string,
  organizationId: string,
  membershipId: string,
  input: { status?: OrganizationMemberStatus; roleCode?: string },
) {
  return apiRequest<OrganizationMember>(
    `/organizations/${organizationId}/members/${membershipId}`,
    { method: "PUT", token, body: input },
  );
}

export function removeOrganizationMember(
  token: string,
  organizationId: string,
  membershipId: string,
) {
  return apiRequest<unknown>(
    `/organizations/${organizationId}/members/${membershipId}`,
    { method: "DELETE", token },
  );
}
