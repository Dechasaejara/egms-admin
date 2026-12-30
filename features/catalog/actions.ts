"use server";

import { query } from "@/lib/query";

import type { QueryResult } from "@/lib/query";

import { getGoodsCategories, getUnitsOfMeasure } from "@/lib/api/reference";

import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { listFacilities } from "@/lib/api/facilities";
import { listProductionLines } from "@/lib/api/production-lines";
import { mapPool } from "@/lib/map-pool";
import type { ProductionLine } from "@/lib/api/types";

import { canApproveProduct, canCreateProduct, canUpdateProduct } from "@/lib/auth/permissions";

import {
  addProductPackaging,
  addProductVariant,
  approveProduct,
  createProduct,
  discontinueProduct,
  getProduct,
  rejectProduct,
  submitProduct,
  suspendProduct,
  updateProduct,
  type CreateVariantInput,
} from "@/lib/api/products";
import type { AuthUser, Organization, ProductVariant, ReferenceItem, UnitOfMeasure } from "@/lib/api/types";
import {
  assertProductApprove,
  assertProductCreate,
  assertProductUpdate,
  isActionState,
  resolveActionUser,
} from "@/lib/actions/action-auth";
import { requireAdminPortalSession, withAccessToken } from "@/lib/dal"; // pragma: allowlist secret
import { packagingLevelSchema } from "@/features/catalog/schemas";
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

async function requireProductCreate(): Promise<AuthUser | ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertProductCreate(auth);
  if (denied) return denied;
  return auth;
}

async function requireProductUpdate(): Promise<AuthUser | ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertProductUpdate(auth);
  if (denied) return denied;
  return auth;
}

async function requireProductApprove(): Promise<AuthUser | ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertProductApprove(auth);
  if (denied) return denied;
  return auth;
}

export async function loadProductVariants(productId: string): Promise<ProductVariant[]> {
  if (!productId) return [];
  try {
    const product = await withAccessToken((token) => getProduct(token, productId));
    return product.variants ?? [];
  } catch {
    return [];
  }
}

export async function createProductAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await requireProductCreate();
  if (isActionState(auth)) return auth;
  const required = requireAll(formData, [
    { name: "organizationId", errorKey: "common.selectOrganization" },
    { name: "goodsCategoryId", errorKey: "common.selectCategory" },
    { name: "nameEn", errorKey: "validation.requiredNameEn" },
    { name: "nameAm", errorKey: "validation.requiredNameAm" },
    { name: "primaryUnitId", errorKey: "common.selectUnit" },
  ]);
  if (required) return required;

  const input = {
    goodsCategoryId: textField(formData, "goodsCategoryId"),
    nameEn: textField(formData, "nameEn"),
    nameAm: textField(formData, "nameAm"),
    primaryUnitId: textField(formData, "primaryUnitId"),
    brandNameEn: optionalTextField(formData, "brandNameEn"),
    brandNameAm: optionalTextField(formData, "brandNameAm"),
    descriptionEn: optionalTextField(formData, "descriptionEn"),
    descriptionAm: optionalTextField(formData, "descriptionAm"),
    manufacturerReference: optionalTextField(formData, "manufacturerReference"),
    productionLineIds: formData
      .getAll("productionLineIds")
      .map((value) => String(value).trim())
      .filter(Boolean),
  };
  const organizationId = textField(formData, "organizationId");
  const organizationType = textField(formData, "organizationType");
  if (organizationType === "MANUFACTURER" && !input.productionLineIds.length) {
    return { errorKey: "catalog.productionLinesRequired" };
  }
  if (formData.get("_modal") === "1") {
    return runMutation(
      "/catalog",
      (token) =>
        createProduct(token, {
          ...input,
          organizationId,
        }),
      { authorize: canCreateProduct, layout: true, okKey: "toast.productCreated" });
  }
  return runRedirect(async (token) => {
    const product = await createProduct(token, {
      ...input,
      organizationId,
    });
    return `/catalog/${product.id}`;
  }, canCreateProduct);
}

export async function updateProductAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await requireProductUpdate();
  if (isActionState(auth)) return auth;
  return runMutation(
    `/catalog/${id}`,
    (token) =>
      updateProduct(token, id, {
        nameEn: String(formData.get("nameEn") ?? "") || undefined,
        nameAm: String(formData.get("nameAm") ?? "") || undefined,
        brandNameEn: String(formData.get("brandNameEn") ?? "") || undefined,
        brandNameAm: String(formData.get("brandNameAm") ?? "") || undefined,
        descriptionEn: String(formData.get("descriptionEn") ?? "") || undefined,
        descriptionAm: String(formData.get("descriptionAm") ?? "") || undefined,
      }),
    formData.get("_modal") === "1"
      ? { authorize: canUpdateProduct, layout: true, okKey: "toast.productUpdated" }
      : { authorize: canUpdateProduct, okKey: "toast.productUpdated" });
}

export async function submitProductAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  const auth = await requireProductCreate();
  if (isActionState(auth)) return auth;
  return runMutation(`/catalog/${id}`, (token) => submitProduct(token, id), {
    okKey: "toast.productSubmitted",
    authorize: canCreateProduct,

  });
}

export async function approveProductAction(
  id: string,
  _p: ActionState,
  _formData: FormData,
) {
  const auth = await requireProductApprove();
  if (isActionState(auth)) return auth;
  return runMutation(`/catalog/${id}`, (token) =>
    approveProduct(token, id),
  { authorize: canApproveProduct, okKey: "toast.productApproved" });
}

export async function rejectProductAction(
  id: string,
  _p: ActionState,
  _formData: FormData,
) {
  const auth = await requireProductApprove();
  if (isActionState(auth)) return auth;
  return runMutation(`/catalog/${id}`, (token) =>
    rejectProduct(token, id),
  { authorize: canApproveProduct, okKey: "toast.productRejected" });
}

export async function suspendProductAction(
  id: string,
  _p: ActionState,
  _formData: FormData,
) {
  const auth = await requireProductApprove();
  if (isActionState(auth)) return auth;
  return runMutation(`/catalog/${id}`, (token) =>
    suspendProduct(token, id),
  { authorize: canApproveProduct, okKey: "toast.productUpdated" });
}

export async function discontinueProductAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  const auth = await requireProductApprove();
  if (isActionState(auth)) return auth;
  return runMutation(`/catalog/${id}`, (token) => discontinueProduct(token, id), {
    okKey: "toast.productDiscontinued",
    authorize: canApproveProduct,

  });
}

export async function addVariantAction(
  productId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await requireProductUpdate();
  if (isActionState(auth)) return auth;
  const required = requireAll(formData, [
    { name: "code", errorKey: "validation.requiredCode" },
    { name: "nameEn", errorKey: "validation.requiredNameEn" },
    { name: "nameAm", errorKey: "validation.requiredNameAm" },
  ]);
  if (required) return required;

  const input: CreateVariantInput = {
    code: textField(formData, "code"),
    nameEn: textField(formData, "nameEn"),
    nameAm: textField(formData, "nameAm"),
    sku: String(formData.get("sku") ?? "") || undefined,
    gtin: String(formData.get("gtin") ?? "") || undefined,
    volume: formData.get("volume") ? Number(formData.get("volume")) : undefined,
    unitId: String(formData.get("unitId") ?? "") || undefined,
  };
  return runMutation(`/catalog/${productId}`, (token) =>
    addProductVariant(token, productId, input),
  { authorize: canUpdateProduct, okKey: "toast.variantUpdated" });
}

export async function addPackagingAction(
  productId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await requireProductUpdate();
  if (isActionState(auth)) return auth;
  const required = requireAll(formData, [
    { name: "level", errorKey: "validation.requiredType" },
    { name: "code", errorKey: "validation.requiredCode" },
  ]);
  if (required) return required;

  const level = packagingLevelSchema.safeParse(textField(formData, "level"));
  if (!level.success) return { errorKey: "validation.requiredType" };

  return runMutation(`/catalog/${productId}`, (token) =>
    addProductPackaging(token, productId, {
      level: level.data,
      code: textField(formData, "code"),
      unitsPerParent: formData.get("unitsPerParent")
        ? Number(formData.get("unitsPerParent"))
        : undefined,
    }),
  { authorize: canUpdateProduct, okKey: "toast.packagingUpdated" });
}

export type CreateProductLookups = {
  organizations: QueryResult<Organization[]>;
  categories: ReferenceItem[];
  units: UnitOfMeasure[];
};

export async function loadCreateProductLookups(): Promise<
  QueryResult<CreateProductLookups>
> {
  const session = await requireAdminPortalSession(); // pragma: allowlist secret
  if (!canCreateProduct(session.user)) {
    return {
      ok: false,
      error: {
        message: "Forbidden",
        code: "FORBIDDEN",
        status: 403,
      },
    };
  }

  const [organizations, categories, units] = await Promise.all([
    query((token) => listOrganizationsForScopePicker(token)),
    query((token) => getGoodsCategories(token)),
    query((token) => getUnitsOfMeasure(token)),
  ]);
  if (!categories.ok) return categories;
  if (!units.ok) return units;

  return {
    ok: true,
    data: {
      organizations,
      categories: categories.data,
      units: units.data,
    },
  };
}

export async function loadOrganizationProductionLines(
  organizationId: string,
): Promise<ProductionLine[]> {
  if (!organizationId) return [];
  const session = await requireAdminPortalSession(); // pragma: allowlist secret
  if (!canCreateProduct(session.user) && !canUpdateProduct(session.user)) {
    return [];
  }
  try {
    return await withAccessToken(async (token) => {
      const facilities = await listFacilities(token, organizationId, {
        status: "ACTIVE",
      });
      const groups = await mapPool(facilities.slice(0, 20), 3, (facility) =>
        listProductionLines(token, facility.id, { status: "ACTIVE" }),
      );
      return groups.flat();
    });
  } catch {
    return [];
  }
}
