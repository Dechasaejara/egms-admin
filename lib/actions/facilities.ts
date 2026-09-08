"use server";

import {
  approveFacility,
  closeFacility,
  createFacility,
  suspendFacility,
  updateFacility,
} from "@/lib/api/facilities";
import type { FacilityType } from "@/lib/api/types";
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

function reason(formData: FormData) {
  return String(formData.get("reason") ?? "").trim();
}

export async function createFacilityAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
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
      { layout: true, okKey: "toast.facilityCreated" },
    );
  }
  return runRedirect(async (token) => {
    const facility = await createFacility(token, {
      ...input,
      organizationId,
    });
    return `/facilities/${facility.id}`;
  });
}

export async function updateFacilityAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runMutation(
    `/facilities/${id}`,
    (token) =>
      updateFacility(token, id, {
        nameEn: String(formData.get("nameEn") ?? "") || undefined,
        nameAm: String(formData.get("nameAm") ?? "") || undefined,
        addressLine1: String(formData.get("addressLine1") ?? "") || undefined,
      }),
    formData.get("_modal") === "1"
      ? { layout: true, okKey: "toast.facilityUpdated" }
      : { okKey: "toast.facilityUpdated" },
  );
}

export async function approveFacilityAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return runMutation(`/facilities/${id}`, (token) => approveFacility(token, id), {
    okKey: "toast.facilityApproved",
  });
}

export async function suspendFacilityAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/facilities/${id}`, (token) =>
    suspendFacility(token, id, reason(formData) || undefined),
  { okKey: "toast.facilitySuspended" });
}

export async function closeFacilityAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/facilities/${id}`, (token) =>
    closeFacility(token, id, reason(formData) || undefined),
  { okKey: "toast.facilityClosed" });
}
