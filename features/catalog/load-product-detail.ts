import "server-only";

import { getOrganization } from "@/lib/api/organizations";
import { getProductForFeature } from "@/features/catalog/api";
import type { AuthUser, Organization, Product } from "@/lib/api/types";
import {
  canApproveProduct,
  canCreateProduct,
  canReadProduct,
  canUpdateProduct,
} from "@/lib/auth/permissions";
import {
  queryRecord,
  type FeatureResult,
  type QueryResult,
} from "@/lib/query";
import { productActions } from "@/features/workflows/workflow";

export type ProductDetailModel = {
  product: Product;
  organization: QueryResult<Organization> | null;
  canApprove: boolean;
  canEditChildren: boolean;
  canSubmitDraftProduct: boolean;
  actions: ReturnType<typeof productActions>;
};

export async function loadProductDetailModel(
  id: string,
  actor: AuthUser,
): Promise<FeatureResult<ProductDetailModel>> {
  if (!canReadProduct(actor)) {
    return { kind: "forbidden" };
  }

  const product = await queryRecord((token) => getProductForFeature(token, id));
  if (!product.ok) {
    return { kind: "error", error: product.error };
  }

  const organization = product.data.organizationId
    ? await queryRecord((token) =>
        getOrganization(token, product.data.organizationId),
      )
    : null;

  const variants = product.data.variants ?? [];
  const hasDraftVariants = variants.some(
    (variant) => (variant.status ?? "").toUpperCase() === "DRAFT",
  );
  const hasPendingVariants = variants.some(
    (variant) => (variant.status ?? "").toUpperCase() === "PENDING_APPROVAL",
  );
  const canEditChildren = canUpdateProduct(actor);

  return {
    kind: "ok",
    data: {
      product: product.data,
      organization,
      canApprove: canApproveProduct(actor),
      canEditChildren,
      canSubmitDraftProduct: canCreateProduct(actor),
      actions: productActions(product.data.status, {
        hasDraftVariants,
        hasPendingVariants,
      }),
    },
  };
}

export function canSubmitActiveVariants(
  product: Product,
  actor: AuthUser,
): boolean {
  const productStatus = (product.status ?? "").toUpperCase();
  const hasDraftVariants = (product.variants ?? []).some(
    (variant) => (variant.status ?? "").toUpperCase() === "DRAFT",
  );
  return productStatus === "ACTIVE" && hasDraftVariants && canUpdateProduct(actor);
}
