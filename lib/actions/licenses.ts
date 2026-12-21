"use server";

import { canApproveLicense, canCreateLicense } from "@/lib/auth/permissions";

import { getOrganization } from "@/lib/api/organizations";
import {
  approveLicenseApplication,
  attachLicenseApplicationDocuments,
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
  denyUnauthorizedMutation,
  runMutation,
  runRedirect,
  type ActionState,
} from "@/lib/actions/state";
import { isImporterOrg } from "@/lib/org-type";
import { requireAll, textField } from "@/lib/validation/form-data";
import { withAccessToken } from "@/lib/dal";
function reason(formData: FormData) {
  return String(formData.get("reason") ?? "").trim();
}

function ids(formData: FormData, name: string) {
  return [...new Set(formData.getAll(name).map((value) => String(value).trim()).filter(Boolean))];
}

export async function createLicenseApplicationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const denied = await denyUnauthorizedMutation(canCreateLicense);
  if (denied) return denied;
  const facilityIds = ids(formData, "facilityIds");
  const productIds = ids(formData, "productIds");
  const required = requireAll(formData, [
    { name: "organizationId", errorKey: "common.selectOrganization" },
    { name: "licenseType", errorKey: "validation.requiredType" },
  ]);
  if (required) return required;

  const organizationId = textField(formData, "organizationId");
  const licenseType = String(formData.get("licenseType") ?? "");
  const org = await withAccessToken((token) => getOrganization(token, organizationId));
  const importer = isImporterOrg(org);
  if (importer && licenseType !== "IMPORT") {
    return { errorKey: "licenses.importTypeRequired" };
  }
  if (importer && !productIds.length) {
    return { errorKey: "licenses.productsRequired" };
  }
  const payload = {
    organizationId,
    licenseType,
    facilityIds: importer ? undefined : facilityIds.length ? facilityIds : undefined,
    productIds: productIds.length ? productIds : undefined,
  };
  if (formData.get("_modal") === "1") {
    return runMutation("/licenses", (token) =>
      createLicenseApplication(token, payload),
    { authorize: canCreateLicense, okKey: "toast.licenseApplicationCreated" });
  }
  return runRedirect(async (token) => {
    const application = await createLicenseApplication(token, payload);
    return `/licenses/applications/${application.id}`;
  }, canCreateLicense);
}

export async function submitLicenseAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return runMutation(`/licenses/applications/${id}`, (token) =>
    submitLicenseApplication(token, id),
  { authorize: canCreateLicense, okKey: "toast.licenseApplicationSubmitted" });
}

export async function reviewLicenseAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/licenses/applications/${id}`, (token) =>
    reviewLicenseApplication(token, id, reason(formData) || undefined),
  { authorize: canApproveLicense, okKey: "toast.licenseApplicationSubmitted" });
}

export async function approveLicenseAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/licenses/applications/${id}`, (token) =>
    approveLicenseApplication(token, id, reason(formData) || undefined),
  { authorize: canApproveLicense, okKey: "toast.licenseApplicationApproved" });
}

export async function rejectLicenseAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/licenses/applications/${id}`, (token) =>
    rejectLicenseApplication(token, id, reason(formData) || undefined),
  { authorize: canApproveLicense, okKey: "toast.licenseApplicationRejected" });
}

export async function withdrawLicenseAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/licenses/applications/${id}`, (token) =>
    withdrawLicenseApplication(token, id, reason(formData) || undefined),
  { authorize: canCreateLicense, okKey: "toast.licenseApplicationWithdrawn" });
}

export async function suspendLicenseAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/licenses/${id}`, (token) =>
    suspendLicense(token, id, reason(formData) || undefined),
  { authorize: canApproveLicense, okKey: "toast.licenseSuspended" });
}

export async function revokeLicenseAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/licenses/${id}`, (token) =>
    revokeLicense(token, id, reason(formData) || undefined),
  { authorize: canApproveLicense, okKey: "toast.licenseRevoked" });
}

export async function renewLicenseAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  return runRedirect(async (token) => {
    const application = await renewLicense(token, id);
    return `/licenses/applications/${application.id}`;
  }, canCreateLicense);
}

export async function attachLicenseApplicationDocumentsAction(
  applicationId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const objectId = String(formData.get("objectId") ?? "").trim();
  const documentType = String(formData.get("documentType") ?? "").trim();
  if (!objectId) return { errorKey: "storage.objectIdRequired" };
  if (!documentType) return { errorKey: "licenses.documentTypeRequired" };

  return runMutation(
    [`/licenses/applications/${applicationId}`, "/licenses"],
    (token) =>
      attachLicenseApplicationDocuments(token, applicationId, {
        documents: [{ objectId, documentType }],
      }),
    { authorize: canCreateLicense, okKey: "licenses.documentAttached" });
}
