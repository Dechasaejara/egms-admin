"use server";

import {
  addProductPackaging,
  addProductVariant,
  approveProduct,
  createProduct,
  discontinueProduct,
  rejectProduct,
  submitProduct,
  suspendProduct,
  updateProduct,
  type CreateVariantInput,
} from "@/lib/api/products";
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

export async function createProductAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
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
      { layout: true, okKey: "toast.productCreated" },
    );
  }
  return runRedirect(async (token) => {
    const product = await createProduct(token, {
      ...input,
      organizationId,
    });
    return `/catalog/${product.id}`;
  });
}

export async function updateProductAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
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
      ? { layout: true, okKey: "toast.productUpdated" }
      : { okKey: "toast.productUpdated" },
  );
}

export async function submitProductAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return runMutation(`/catalog/${id}`, (token) => submitProduct(token, id), {
    okKey: "toast.productSubmitted",
  });
}

export async function approveProductAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/catalog/${id}`, (token) =>
    approveProduct(token, id, reason(formData) || undefined),
  { okKey: "toast.productApproved" });
}

export async function rejectProductAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/catalog/${id}`, (token) =>
    rejectProduct(token, id, reason(formData) || undefined),
  { okKey: "toast.productRejected" });
}

export async function suspendProductAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/catalog/${id}`, (token) =>
    suspendProduct(token, id, reason(formData) || undefined),
  { okKey: "toast.productUpdated" });
}

export async function discontinueProductAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return runMutation(`/catalog/${id}`, (token) => discontinueProduct(token, id), {
    okKey: "toast.productDiscontinued",
  });
}

export async function addVariantAction(
  productId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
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
  { okKey: "toast.variantUpdated" });
}

export async function addPackagingAction(
  productId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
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
  { okKey: "toast.packagingUpdated" });
}
