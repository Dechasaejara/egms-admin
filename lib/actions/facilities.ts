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
  const input = {
    nameEn: String(formData.get("nameEn") ?? "").trim(),
    nameAm: String(formData.get("nameAm") ?? "").trim(),
    type: String(formData.get("type") ?? "") as FacilityType,
    regionId: String(formData.get("regionId") ?? ""),
    zoneId: String(formData.get("zoneId") ?? ""),
    woredaId: String(formData.get("woredaId") ?? ""),
    kebeleId: String(formData.get("kebeleId") ?? ""),
    addressLine1: String(formData.get("addressLine1") ?? "") || undefined,
  };
  const organizationId = String(formData.get("organizationId") ?? "").trim();
  if (!organizationId) {
    return { errorKey: "common.selectOrganization" };
  }
  if (formData.get("_modal") === "1") {
    return runMutation(
      "/facilities",
      (token) =>
        createFacility(token, {
          ...input,
          organizationId,
        }),
      { layout: true },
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
    formData.get("_modal") === "1" ? { layout: true } : undefined,
  );
}

export async function approveFacilityAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return runMutation(`/facilities/${id}`, (token) => approveFacility(token, id));
}

export async function suspendFacilityAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/facilities/${id}`, (token) =>
    suspendFacility(token, id, reason(formData) || undefined),
  );
}

export async function closeFacilityAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/facilities/${id}`, (token) =>
    closeFacility(token, id, reason(formData) || undefined),
  );
}
