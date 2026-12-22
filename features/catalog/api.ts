import "server-only";
import type { AuthUser, Organization, Paginated, Product, ProductPackaging, ProductVariant } from "@/lib/api/types";
import type { FeatureResult, QueryResult } from "@/lib/query";
import { createPackagingInputSchema, createProductInputSchema, createVariantInputSchema, listProductsQuerySchema, productSchema, type ListProductsQuery } from "@/features/catalog/schemas";
import { productActions } from "@/features/workflows/workflow";
import { getOrganization } from "@/lib/api/organizations";
import { addProductPackaging, addProductVariant, createProduct, getProduct, listProductsPage, type CreateProductInput, type CreateVariantInput } from "@/lib/api/products";
import { canApproveProduct, canCreateProduct, canReadProduct, canUpdateProduct } from "@/lib/auth/permissions";
import { queryRecord } from "@/lib/query";

function logProductParseFailure(scope: string, error: unknown) {
  console.error(`Product ${scope} failed schema parse`, error);
}

function keepProduct(scope: string, product: Product): Product {
  const parsed = productSchema.safeParse(product);
  if (!parsed.success) {
    logProductParseFailure(scope, parsed.error.flatten());
  }
  return product;
}

export async function listProductsForFeature(
  token: string,
  organizationId: string,
  filters: ListProductsQuery | Record<string, unknown> = {},
): Promise<Paginated<Product>> {
  const query = listProductsQuerySchema.parse(filters);
  const page = await listProductsPage(token, organizationId, {
    search: query.search,
    status: query.status,
    variantStatus: query.variantStatus,
    goodsCategoryId: query.goodsCategoryId,
    page: query.page,
    pageSize: query.pageSize,
  });
  return {
    ...page,
    data: page.data.map((product) => keepProduct("list row", product)),
  };
}

export async function getProductForFeature(
  token: string,
  id: string,
): Promise<Product> {
  const product = await getProduct(token, id);
  return keepProduct("detail", product);
}

export function createProductForFeature(
  token: string,
  input: CreateProductInput,
) {
  return createProduct(token, createProductInputSchema.parse(input));
}

export function addProductVariantForFeature(
  token: string,
  id: string,
  input: CreateVariantInput,
) {
  return addProductVariant(token, id, createVariantInputSchema.parse(input));
}

export function addProductPackagingForFeature(
  token: string,
  id: string,
  input: {
    level: string;
    code: string;
    unitsPerParent?: number;
  },
) {
  return addProductPackaging(
    token,
    id,
    createPackagingInputSchema.parse(input),
  );
}

export {
  addProductPackaging,
  addProductVariant,
  approveProduct,
  createProduct,
  discontinueProduct,
  getProduct,
  listProductsPage,
  rejectProduct,
  submitProduct,
  suspendProduct,
  updateProduct,
} from "@/lib/api/products";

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
