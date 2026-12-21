"use server";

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
import type { AuthUser, ProductVariant } from "@/lib/api/types";
import {
  assertProductApprove,
  assertProductCreate,
  assertProductUpdate,
  isActionState,
  resolveActionUser,
} from "@/lib/actions/action-auth";
import { withAccessToken } from "@/lib/dal";
import {
  optionalNumberField,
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
    exciseRate: optionalNumberField(formData, "exciseRate"),
  };
  const organizationId = textField(formData, "organizationId");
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
        exciseRate: formData.get("exciseRate")
          ? Number(formData.get("exciseRate"))
          : undefined,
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
  formData: FormData,
) {
  const auth = await requireProductApprove();
  if (isActionState(auth)) return auth;
  return runMutation(`/catalog/${id}`, (token) =>
    approveProduct(token, id, reason(formData) || undefined),
  { authorize: canApproveProduct, okKey: "toast.productApproved" });
}

export async function rejectProductAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  const auth = await requireProductApprove();
  if (isActionState(auth)) return auth;
  return runMutation(`/catalog/${id}`, (token) =>
    rejectProduct(token, id, reason(formData) || undefined),
  { authorize: canApproveProduct, okKey: "toast.productRejected" });
}

export async function suspendProductAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  const auth = await requireProductApprove();
  if (isActionState(auth)) return auth;
  return runMutation(`/catalog/${id}`, (token) =>
    suspendProduct(token, id, reason(formData) || undefined),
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

  return runMutation(`/catalog/${productId}`, (token) =>
    addProductPackaging(token, productId, {
      level: textField(formData, "level"),
      code: textField(formData, "code"),
      unitsPerParent: formData.get("unitsPerParent")
        ? Number(formData.get("unitsPerParent"))
        : undefined,
    }),
  { authorize: canUpdateProduct, okKey: "toast.packagingUpdated" });
}

