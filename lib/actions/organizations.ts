"use server";

import { revalidatePath } from "next/cache";
import {
  activateOrganizationMember,
  approveOrganization,
  closeOrganization,
  inviteOrganizationMember,
  reactivateOrganization,
  rejectOrganizationKyc,
  removeOrganizationMember,
  submitOrganization,
  submitOrganizationKyc,
  suspendOrganization,
  verifyOrganizationKyc,
} from "@/lib/api/organizations";
import { runMutation, type ActionState } from "@/lib/actions/state";
import { ALL_ORGS_VALUE, setSelectedOrganizationId } from "@/lib/session";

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
  });
}

export async function submitKycAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
) {
  return runMutation(`/organizations/${id}`, (token) =>
    submitOrganizationKyc(token, id),
  );
}

export async function verifyKycAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
) {
  return runMutation(`/organizations/${id}`, (token) =>
    verifyOrganizationKyc(token, id, { notes: reason(formData) || undefined }),
  );
}

export async function rejectKycAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
) {
  return runMutation(`/organizations/${id}`, (token) =>
    rejectOrganizationKyc(token, id, { notes: reason(formData) || undefined }),
  );
}

export async function approveOrgAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
) {
  return runMutation(`/organizations/${id}`, (token) => approveOrganization(token, id), {
    layout: true,
  });
}

export async function suspendOrgAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
) {
  return runMutation(`/organizations/${id}`, (token) =>
    suspendOrganization(token, id, reason(formData) || undefined),
  );
}

export async function reactivateOrgAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
) {
  return runMutation(`/organizations/${id}`, (token) =>
    reactivateOrganization(token, id),
  );
}

export async function closeOrgAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
) {
  return runMutation(`/organizations/${id}`, (token) =>
    closeOrganization(token, id, reason(formData) || undefined),
  );
}

export async function inviteMemberAction(
  organizationId: string,
  _prev: ActionState,
  formData: FormData,
) {
  const userId = String(formData.get("userId") ?? "").trim();
  const roleCode = String(formData.get("roleCode") ?? "").trim();
  return runMutation(`/organizations/${organizationId}`, (token) =>
    inviteOrganizationMember(token, organizationId, { userId, roleCode }),
  );
}

export async function activateMemberAction(
  organizationId: string,
  membershipId: string,
  _prev: ActionState,
  _formData: FormData,
) {
  return runMutation(`/organizations/${organizationId}`, (token) =>
    activateOrganizationMember(token, organizationId, membershipId),
  );
}

export async function removeMemberAction(
  organizationId: string,
  membershipId: string,
  _prev: ActionState,
  _formData: FormData,
) {
  return runMutation(`/organizations/${organizationId}`, (token) =>
    removeOrganizationMember(token, organizationId, membershipId),
  );
}

export async function setOrganizationAction(formData: FormData) {
  const id = String(formData.get("organizationId") ?? "").trim();
  await setSelectedOrganizationId(id || ALL_ORGS_VALUE);
  revalidatePath("/", "layout");
}
