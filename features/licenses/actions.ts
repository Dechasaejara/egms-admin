"use server";

import { query } from "@/lib/query";

import type { QueryResult } from "@/lib/query";

import type { Facility, LicenseType, Organization, Product } from "@/lib/api/types";

import { listProductsPage } from "@/lib/api/products";

import { listFacilitiesPage } from "@/lib/api/facilities";

import { canApproveLicense, canCreateLicense, canReadLicense } from "@/lib/auth/permissions";

import { getOrganization, listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { LICENSE_ALL_ORGS_CONCURRENCY, LICENSE_ALL_ORGS_FANOUT_CAP, LICENSE_NESTED_LIST_LIMIT, approveLicenseApplication, attachLicenseApplicationDocuments, createLicenseApplication, listLicenseTypesForFeature, rejectLicenseApplication, renewLicense, reviewLicenseApplication, revokeLicense, submitLicenseApplication, suspendLicense, withdrawLicenseApplication } from "@/features/licenses/api";
import {
  denyUnauthorizedMutation,
  runMutation,
  runRedirect,
  type ActionState,
} from "@/lib/actions/state";
import { isImporterOrg } from "@/lib/org-type";
import { requireAll, textField } from "@/lib/validation/form-data";
import { requireAdminPortalSession, withAccessToken } from "@/lib/dal"; // pragma: allowlist secret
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
  _formData: FormData,
) {
  return runMutation(`/licenses/applications/${id}`, (token) =>
    reviewLicenseApplication(token, id),
  { authorize: canApproveLicense, okKey: "toast.licenseApplicationSubmitted" });
}

export async function approveLicenseAction(
  id: string,
  _p: ActionState,
  _formData: FormData,
) {
  return runMutation(`/licenses/applications/${id}`, (token) =>
    approveLicenseApplication(token, id),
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
  _formData: FormData,
) {
  return runMutation(`/licenses/applications/${id}`, (token) =>
    withdrawLicenseApplication(token, id),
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

export type CreateLicenseApplicationLookups = {
  organizations: QueryResult<Organization[]>;
  licenseTypes: QueryResult<LicenseType[]>;
  facilities: Facility[];
  products: Product[];
};

async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  mapper: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await mapper(items[index]);
    }
  }
  const workers = Math.min(concurrency, items.length);
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return results;
}

async function loadBoundedOrgRows<T>(
  token: string,
  organizations: Organization[],
  loadPage: (organizationId: string) => Promise<{ data: T[] }>,
): Promise<T[]> {
  const scoped = organizations.slice(0, LICENSE_ALL_ORGS_FANOUT_CAP);
  const pages = await mapPool(scoped, LICENSE_ALL_ORGS_CONCURRENCY, (organization) =>
    loadPage(organization.id),
  );
  return pages.flatMap((page) => page.data);
}

export async function loadCreateLicenseApplicationLookups(): Promise<
  QueryResult<CreateLicenseApplicationLookups>
> {
  const session = await requireAdminPortalSession(); // pragma: allowlist secret
  if (!canReadLicense(session.user) || !canCreateLicense(session.user)) {
    return {
      ok: false,
      error: {
        message: "Forbidden",
        code: "FORBIDDEN",
        status: 403,
      },
    };
  }

  const [organizations, licenseTypes] = await Promise.all([
    query((token) => listOrganizationsForScopePicker(token)),
    query((token) => listLicenseTypesForFeature(token)),
  ]);

  const orgRows = organizations.ok
    ? organizations.data.slice(0, LICENSE_ALL_ORGS_FANOUT_CAP)
    : [];

  const [facilities, products] = await Promise.all([
    query((token) =>
      loadBoundedOrgRows(token, orgRows, (organizationId) =>
        listFacilitiesPage(token, organizationId, {
          status: "ACTIVE",
          page: 1,
          pageSize: LICENSE_NESTED_LIST_LIMIT,
        }),
      ),
    ),
    query((token) =>
      loadBoundedOrgRows(token, orgRows, (organizationId) =>
        listProductsPage(token, organizationId, {
          status: "ACTIVE",
          page: 1,
          pageSize: LICENSE_NESTED_LIST_LIMIT,
        }),
      ),
    ),
  ]);

  return {
    ok: true,
    data: {
      organizations,
      licenseTypes,
      facilities: facilities.ok ? facilities.data : [],
      products: products.ok ? products.data : [],
    },
  };
}
