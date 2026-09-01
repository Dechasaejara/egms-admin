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
  const input = {
    goodsCategoryId: String(formData.get("goodsCategoryId") ?? ""),
    nameEn: String(formData.get("nameEn") ?? "").trim(),
    nameAm: String(formData.get("nameAm") ?? "").trim(),
    primaryUnitId: String(formData.get("primaryUnitId") ?? ""),
    brandNameEn: String(formData.get("brandNameEn") ?? "") || undefined,
    brandNameAm: String(formData.get("brandNameAm") ?? "") || undefined,
    descriptionEn: String(formData.get("descriptionEn") ?? "") || undefined,
    descriptionAm: String(formData.get("descriptionAm") ?? "") || undefined,
    manufacturerReference:
      String(formData.get("manufacturerReference") ?? "") || undefined,
    exciseRate: formData.get("exciseRate")
      ? Number(formData.get("exciseRate"))
      : undefined,
  };
  const organizationId = String(formData.get("organizationId") ?? "").trim();
  if (!organizationId) {
    return { errorKey: "common.selectOrganization" };
  }
  if (formData.get("_modal") === "1") {
    return runMutation(
      "/catalog",
      (token) =>
        createProduct(token, {
          ...input,
          organizationId,
        }),
      { layout: true },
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
    formData.get("_modal") === "1" ? { layout: true } : undefined,
  );
}

export async function submitProductAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return runMutation(`/catalog/${id}`, (token) => submitProduct(token, id));
}

export async function approveProductAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/catalog/${id}`, (token) =>
    approveProduct(token, id, reason(formData) || undefined),
  );
}

export async function rejectProductAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/catalog/${id}`, (token) =>
    rejectProduct(token, id, reason(formData) || undefined),
  );
}

export async function suspendProductAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/catalog/${id}`, (token) =>
    suspendProduct(token, id, reason(formData) || undefined),
  );
}

export async function discontinueProductAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return runMutation(`/catalog/${id}`, (token) => discontinueProduct(token, id));
}

export async function addVariantAction(
  productId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const input: CreateVariantInput = {
    code: String(formData.get("code") ?? "").trim(),
    nameEn: String(formData.get("nameEn") ?? "").trim(),
    nameAm: String(formData.get("nameAm") ?? "").trim(),
    sku: String(formData.get("sku") ?? "") || undefined,
    gtin: String(formData.get("gtin") ?? "") || undefined,
    volume: formData.get("volume") ? Number(formData.get("volume")) : undefined,
    unitId: String(formData.get("unitId") ?? "") || undefined,
  };
  return runMutation(`/catalog/${productId}`, (token) =>
    addProductVariant(token, productId, input),
  );
}

export async function addPackagingAction(
  productId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runMutation(`/catalog/${productId}`, (token) =>
    addProductPackaging(token, productId, {
      level: String(formData.get("level") ?? "").trim(),
      code: String(formData.get("code") ?? "").trim(),
      unitsPerParent: formData.get("unitsPerParent")
        ? Number(formData.get("unitsPerParent"))
        : undefined,
    }),
  );
}
