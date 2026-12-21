import "server-only";

import {
  addProductPackaging,
  addProductVariant,
  createProduct,
  getProduct,
  listProductsPage,
  type CreateProductInput,
  type CreateVariantInput,
} from "@/lib/api/products";
import type { Paginated, Product } from "@/lib/api/types";
import {
  createPackagingInputSchema,
  createProductInputSchema,
  createVariantInputSchema,
  listProductsQuerySchema,
  productSchema,
  type ListProductsQuery,
} from "@/features/catalog/schemas";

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
