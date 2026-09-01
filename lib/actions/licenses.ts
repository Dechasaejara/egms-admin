"use server";

import {
  approveLicenseApplication,
  createLicenseApplication,
  rejectLicenseApplication,
  renewLicense,
  reviewLicenseApplication,
  revokeLicense,
  submitLicenseApplication,
  suspendLicense,
  withdrawLicenseApplication,
} from "@/lib/api/licenses";
import {
  runMutation,
  runRedirect,
  type ActionState,
} from "@/lib/actions/state";

function reason(formData: FormData) {
  return String(formData.get("reason") ?? "").trim();
}

export async function createLicenseApplicationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const facilityIds = String(formData.get("facilityIds") ?? "")
    .split(/[\s,]+/)
    .filter(Boolean);
  const productIds = String(formData.get("productIds") ?? "")
    .split(/[\s,]+/)
    .filter(Boolean);
  const organizationId = String(formData.get("organizationId") ?? "").trim();
  if (!organizationId) {
    return { errorKey: "common.selectOrganization" };
  }
  const payload = {
    organizationId,
    licenseType: String(formData.get("licenseType") ?? ""),
    facilityIds: facilityIds.length ? facilityIds : undefined,
    productIds: productIds.length ? productIds : undefined,
  };
  if (formData.get("_modal") === "1") {
    return runMutation("/licenses", (token) =>
      createLicenseApplication(token, payload),
    );
  }
  return runRedirect(async (token) => {
    const application = await createLicenseApplication(token, payload);
    return `/licenses/applications/${application.id}`;
  });
}

export async function submitLicenseAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return runMutation(`/licenses/applications/${id}`, (token) =>
    submitLicenseApplication(token, id),
  );
}

export async function reviewLicenseAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/licenses/applications/${id}`, (token) =>
    reviewLicenseApplication(token, id, reason(formData) || undefined),
  );
}

export async function approveLicenseAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/licenses/applications/${id}`, (token) =>
    approveLicenseApplication(token, id, reason(formData) || undefined),
  );
}

export async function rejectLicenseAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/licenses/applications/${id}`, (token) =>
    rejectLicenseApplication(token, id, reason(formData) || undefined),
  );
}

export async function withdrawLicenseAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/licenses/applications/${id}`, (token) =>
    withdrawLicenseApplication(token, id, reason(formData) || undefined),
  );
}

export async function suspendLicenseAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/licenses/${id}`, (token) =>
    suspendLicense(token, id, reason(formData) || undefined),
  );
}

export async function revokeLicenseAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/licenses/${id}`, (token) =>
    revokeLicense(token, id, reason(formData) || undefined),
  );
}

export async function renewLicenseAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  return runRedirect(async (token) => {
    const application = await renewLicense(token, id);
    return `/licenses/applications/${application.id}`;
  });
}
