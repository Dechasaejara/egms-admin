"use server";

import { query, queryPublic } from "@/lib/query";

import type { QueryResult } from "@/lib/query";

import { requireAdminPortalSession } from "@/lib/dal"; // pragma: allowlist secret

import { getRegions } from "@/lib/api/reference";

import { listOrganizationsForScopePicker } from "@/lib/api/organizations";

import { canApproveFacility, canCreateFacility, canReadFacility, canUpdateFacility } from "@/lib/auth/permissions";

import {
  approveFacility,
  closeFacility,
  createFacility,
  suspendFacility,
  updateFacility,
} from "@/lib/api/facilities";
import type { AuthUser, GeoNode, Organization } from "@/lib/api/types";
import type { FacilityType } from "@/lib/api/types";
import {
  assertFacilityApprove,
  assertFacilityCreate,
  assertFacilityUpdate,
  isActionState,
  resolveActionUser,
} from "@/lib/actions/action-auth";
import {
  optionalTextField,
  requireAll,
  textField,
} from "@/lib/validation/form-data";
import {
  runMutation,
  runRedirect,
  type ActionState,
} from "@/lib/actions/state";

async function requireFacilityCreate(): Promise<AuthUser | ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertFacilityCreate(auth);
  if (denied) return denied;
  return auth;
}

async function requireFacilityUpdate(): Promise<AuthUser | ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertFacilityUpdate(auth);
  if (denied) return denied;
  return auth;
}

async function requireFacilityApprove(): Promise<AuthUser | ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertFacilityApprove(auth);
  if (denied) return denied;
  return auth;
}

export async function createFacilityAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await requireFacilityCreate();
  if (isActionState(auth)) return auth;
  const required = requireAll(formData, [
    { name: "organizationId", errorKey: "common.selectOrganization" },
    { name: "nameEn", errorKey: "validation.requiredNameEn" },
    { name: "nameAm", errorKey: "validation.requiredNameAm" },
    { name: "type", errorKey: "validation.requiredType" },
    { name: "regionId", errorKey: "common.selectRegion" },
    { name: "zoneId", errorKey: "common.selectZone" },
    { name: "woredaId", errorKey: "common.selectWoreda" },
    { name: "kebeleId", errorKey: "common.selectKebele" },
  ]);
  if (required) return required;

  const input = {
    nameEn: textField(formData, "nameEn"),
    nameAm: textField(formData, "nameAm"),
    type: String(formData.get("type") ?? "") as FacilityType,
    regionId: textField(formData, "regionId"),
    zoneId: textField(formData, "zoneId"),
    woredaId: textField(formData, "woredaId"),
    kebeleId: textField(formData, "kebeleId"),
    addressLine1: optionalTextField(formData, "addressLine1"),
  };
  const organizationId = textField(formData, "organizationId");
  if (formData.get("_modal") === "1") {
    return runMutation(
      "/facilities",
      (token) =>
        createFacility(token, {
          ...input,
          organizationId,
        }),
      { authorize: canCreateFacility, layout: true, okKey: "toast.facilityCreated" });
  }
  return runRedirect(async (token) => {
    const facility = await createFacility(token, {
      ...input,
      organizationId,
    });
    return `/facilities/${facility.id}`;
  }, canCreateFacility);
}

export async function updateFacilityAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await requireFacilityUpdate();
  if (isActionState(auth)) return auth;
  return runMutation(
    `/facilities/${id}`,
    (token) =>
      updateFacility(token, id, {
        nameEn: String(formData.get("nameEn") ?? "") || undefined,
        nameAm: String(formData.get("nameAm") ?? "") || undefined,
        addressLine1: String(formData.get("addressLine1") ?? "") || undefined,
      }),
    formData.get("_modal") === "1"
      ? { authorize: canUpdateFacility, layout: true, okKey: "toast.facilityUpdated" }
      : { authorize: canUpdateFacility, okKey: "toast.facilityUpdated" });
}

export async function approveFacilityAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  const auth = await requireFacilityApprove();
  if (isActionState(auth)) return auth;
  return runMutation(`/facilities/${id}`, (token) => approveFacility(token, id), {
    okKey: "toast.facilityApproved",
    authorize: canApproveFacility,

  });
}

export async function suspendFacilityAction(
  id: string,
  _p: ActionState,
  _formData: FormData,
) {
  const auth = await requireFacilityApprove();
  if (isActionState(auth)) return auth;
  return runMutation(`/facilities/${id}`, (token) =>
    suspendFacility(token, id),
  { authorize: canApproveFacility, okKey: "toast.facilitySuspended" });
}

export async function closeFacilityAction(
  id: string,
  _p: ActionState,
  _formData: FormData,
) {
  const auth = await requireFacilityApprove();
  if (isActionState(auth)) return auth;
  return runMutation(`/facilities/${id}`, (token) =>
    closeFacility(token, id),
  { authorize: canApproveFacility, okKey: "toast.facilityClosed" });
}

export type CreateFacilityLookups = {
  regions: GeoNode[];
  organizations: QueryResult<Organization[]>;
};

export async function loadCreateFacilityLookups(): Promise<
  QueryResult<CreateFacilityLookups>
> {
  const session = await requireAdminPortalSession(); // pragma: allowlist secret
  if (!canReadFacility(session.user) || !canCreateFacility(session.user)) {
    return {
      ok: false,
      error: {
        message: "Forbidden",
        code: "FORBIDDEN",
        status: 403,
      },
    };
  }

  const [regions, organizations] = await Promise.all([
    queryPublic(() => getRegions()),
    query((token) => listOrganizationsForScopePicker(token)),
  ]);
  if (!regions.ok) return regions;

  return {
    ok: true,
    data: {
      regions: regions.data,
      organizations,
    },
  };
}
