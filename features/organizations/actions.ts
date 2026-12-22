"use server";

import { queryPublic } from "@/lib/query";

import type { QueryResult } from "@/lib/query";

import { requireAdminPortalSession } from "@/lib/dal"; // pragma: allowlist secret

import { getRegions } from "@/lib/api/reference";

import { canApproveOrganization, canCreateOrganization, canManageOrganizationMembers, canUpdateOrganization } from "@/lib/auth/permissions";

import { activateOrganizationMember, approveOrganization, closeOrganization, createOrganization, getOrganizationTypes, inviteOrganizationMember, reactivateOrganization, rejectOrganizationKyc, removeOrganizationMember, submitOrganization, submitOrganizationKyc, suspendOrganization, updateOrganization, verifyOrganizationKyc } from "@/lib/api/organizations";
import type { GeoNode, OrganizationType } from "@/lib/api/types";
import {
  runMutation,
  runRedirect,
  type ActionState,
} from "@/lib/actions/state";
import { ALL_ORGS_VALUE, setSelectedOrganizationId } from "@/lib/session";
import {
  optionalTextField,
  requireAll,
  textField,
} from "@/lib/validation/form-data";

export type { ActionState };

function reason(formData: FormData) {
  return String(formData.get("reason") ?? formData.get("notes") ?? "").trim();
}

export async function submitOrgAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
) {
  return runMutation(`/organizations/${id}`, (token) => submitOrganization(token, id), {
    layout: true,
    okKey: "toast.organizationSubmitted",
    authorize: canUpdateOrganization,

  });
}

export async function submitKycAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
) {
  return runMutation(`/organizations/${id}`, (token) =>
    submitOrganizationKyc(token, id),
  { authorize: canUpdateOrganization, okKey: "toast.organizationKycSubmitted" });
}

export async function verifyKycAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
) {
  return runMutation(`/organizations/${id}`, (token) =>
    verifyOrganizationKyc(token, id, { notes: reason(formData) || undefined }),
  { authorize: canApproveOrganization, okKey: "toast.organizationKycVerified" });
}

export async function rejectKycAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
) {
  return runMutation(`/organizations/${id}`, (token) =>
    rejectOrganizationKyc(token, id, { notes: reason(formData) || undefined }),
  { authorize: canApproveOrganization, okKey: "toast.organizationKycRejected" });
}

export async function approveOrgAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
) {
  return runMutation(`/organizations/${id}`, (token) => approveOrganization(token, id), {
    layout: true,
    okKey: "toast.organizationApproved",
    authorize: canApproveOrganization,

  });
}

export async function suspendOrgAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
) {
  return runMutation(`/organizations/${id}`, (token) =>
    suspendOrganization(token, id),
  { authorize: canApproveOrganization, okKey: "toast.organizationSuspended" });
}

export async function reactivateOrgAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
) {
  return runMutation(`/organizations/${id}`, (token) =>
    reactivateOrganization(token, id),
  { authorize: canApproveOrganization, okKey: "toast.organizationReactivated" });
}

export async function closeOrgAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
) {
  return runMutation(`/organizations/${id}`, (token) =>
    closeOrganization(token, id),
  { authorize: canApproveOrganization, okKey: "toast.organizationClosed" });
}

export async function inviteMemberAction(
  organizationId: string,
  _prev: ActionState,
  formData: FormData,
) {
  const required = requireAll(formData, [
    { name: "username", errorKey: "validation.requiredUsername" },
    { name: "firstName", errorKey: "validation.requiredFirstName" },
    { name: "lastName", errorKey: "validation.requiredLastName" },
    { name: "roleCode", errorKey: "validation.requiredRoleCode" },
  ]);
  if (required) return required;

  const input = {
    username: textField(formData, "username"),
    firstName: textField(formData, "firstName"),
    lastName: textField(formData, "lastName"),
    roleCode: textField(formData, "roleCode"),
    email: optionalTextField(formData, "email"),
    phone: optionalTextField(formData, "phone"),
    middleName: optionalTextField(formData, "middleName"),
  };
  return runMutation(`/organizations/${organizationId}`, (token) =>
    inviteOrganizationMember(token, organizationId, input),
  { authorize: canManageOrganizationMembers, okKey: "toast.memberInvited" });
}

export async function activateMemberAction(
  organizationId: string,
  membershipId: string,
  _prev: ActionState,
  _formData: FormData,
) {
  return runMutation(
    [
      `/organizations/${organizationId}`,
      `/organizations/${organizationId}/members/${membershipId}`,
    ],
    (token) => activateOrganizationMember(token, organizationId, membershipId),
    { authorize: canManageOrganizationMembers, okKey: "toast.memberActivated" });
}

export async function removeMemberAction(
  organizationId: string,
  membershipId: string,
  _prev: ActionState,
  _formData: FormData,
) {
  return runMutation(
    [`/organizations/${organizationId}`, `/organizations/${organizationId}/members/${membershipId}`],
    (token) => removeOrganizationMember(token, organizationId, membershipId),
    { authorize: canManageOrganizationMembers, okKey: "toast.memberRemoved" });
}

export async function createOrganizationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const required = requireAll(formData, [
    { name: "organizationType", errorKey: "validation.requiredType" },
    { name: "legalNameEn", errorKey: "validation.requiredNameEn" },
    { name: "legalNameAm", errorKey: "validation.requiredNameAm" },
    { name: "tin", errorKey: "validation.requiredTin" },
  ]);
  if (required) return required;

  const input = organizationInputFromForm(formData);
  if (formData.get("_modal") === "1") {
    return runMutation("/organizations", (token) => createOrganization(token, input), {
      layout: true,
      okKey: "toast.organizationCreated",
      authorize: canCreateOrganization,

    });
  }
  return runRedirect(async (token) => {
    const organization = await createOrganization(token, input);
    return `/organizations/${organization.id}`;
  }, canCreateOrganization);
}

function organizationInputFromForm(formData: FormData) {
  return {
    organizationType: String(
      formData.get("organizationType"),
    ) as OrganizationType,
    legalNameEn: textField(formData, "legalNameEn"),
    legalNameAm: textField(formData, "legalNameAm"),
    tin: textField(formData, "tin"),
    tradeNameEn: optionalTextField(formData, "tradeNameEn"),
    tradeNameAm: optionalTextField(formData, "tradeNameAm"),
    registrationNumber: optionalTextField(formData, "registrationNumber"),
    website: optionalTextField(formData, "website"),
    contactEmail: optionalTextField(formData, "contactEmail"),
    contactPhone: optionalTextField(formData, "contactPhone"),
    regionId: optionalTextField(formData, "regionId"),
    zoneId: optionalTextField(formData, "zoneId"),
    woredaId: optionalTextField(formData, "woredaId"),
    kebeleId: optionalTextField(formData, "kebeleId"),
  };
}

export async function updateOrganizationAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
) {
  const input = {
    legalNameEn: optionalTextField(formData, "legalNameEn"),
    legalNameAm: optionalTextField(formData, "legalNameAm"),
    tradeNameEn: optionalTextField(formData, "tradeNameEn"),
    tradeNameAm: optionalTextField(formData, "tradeNameAm"),
    website: optionalTextField(formData, "website"),
    contactEmail: optionalTextField(formData, "contactEmail"),
    contactPhone: optionalTextField(formData, "contactPhone"),
  };
  return runMutation(
    `/organizations/${id}`,
    (token) => updateOrganization(token, id, input),
    formData.get("_modal") === "1"
      ? { authorize: canUpdateOrganization, layout: true, okKey: "toast.organizationUpdated" }
      : { authorize: canUpdateOrganization, okKey: "toast.organizationUpdated" });
}

export async function setOrganizationAction(formData: FormData) {
  const id = String(formData.get("organizationId") ?? "").trim();
  await setSelectedOrganizationId(id || ALL_ORGS_VALUE);
}

export type CreateOrganizationLookups = {
  regions: GeoNode[];
  organizationTypes?: OrganizationType[];
};

export async function loadCreateOrganizationLookups(): Promise<
  QueryResult<CreateOrganizationLookups>
> {
  const session = await requireAdminPortalSession(); // pragma: allowlist secret
  if (!canCreateOrganization(session.user)) {
    return {
      ok: false,
      error: {
        message: "Forbidden",
        code: "FORBIDDEN",
        status: 403,
      },
    };
  }

  const [regions, organizationTypes] = await Promise.all([
    queryPublic(() => getRegions()),
    queryPublic(() => getOrganizationTypes()),
  ]);
  if (!regions.ok) return regions;

  return {
    ok: true,
    data: {
      regions: regions.data,
      organizationTypes: organizationTypes.ok
        ? organizationTypes.data
        : undefined,
    },
  };
}
