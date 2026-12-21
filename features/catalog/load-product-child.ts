import "server-only";

import { getProductForFeature } from "@/features/catalog/api";
import type {
  AuthUser,
  Product,
  ProductPackaging,
  ProductVariant,
} from "@/lib/api/types";
import { canReadProduct } from "@/lib/auth/permissions";
import { queryRecord, type FeatureResult } from "@/lib/query";

export type ProductVariantDetailModel = {
  product: Product;
  variant: ProductVariant;
};

export type ProductPackagingDetailModel = {
  product: Product;
  packaging: ProductPackaging;
};

export async function loadProductVariantModel(
  productId: string,
  variantId: string,
  actor: AuthUser,
): Promise<FeatureResult<ProductVariantDetailModel | null>> {
  if (!canReadProduct(actor)) {
    return { kind: "forbidden" };
  }

  const product = await queryRecord((token) =>
    getProductForFeature(token, productId),
  );
  if (!product.ok) {
    return { kind: "error", error: product.error };
  }

  const variant = (product.data.variants ?? []).find(
    (item) => item.id === variantId,
  );
  if (!variant) {
    return { kind: "ok", data: null };
  }

  return {
    kind: "ok",
    data: { product: product.data, variant },
  };
}

export async function loadProductPackagingModel(
  productId: string,
  packagingId: string,
  actor: AuthUser,
): Promise<FeatureResult<ProductPackagingDetailModel | null>> {
  if (!canReadProduct(actor)) {
    return { kind: "forbidden" };
  }

  const product = await queryRecord((token) =>
    getProductForFeature(token, productId),
  );
  if (!product.ok) {
    return { kind: "error", error: product.error };
  }

  const packaging = (product.data.packaging ?? []).find(
    (item) => item.id === packagingId,
  );
  if (!packaging) {
    return { kind: "ok", data: null };
  }

  return {
    kind: "ok",
    data: { product: product.data, packaging },
  };
}
