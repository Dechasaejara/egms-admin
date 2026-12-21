import "server-only";
import { cache } from "react";
import { apiList, apiPage, apiRequest } from "@/lib/api/client";
import type { Paginated, Product } from "@/lib/api/types";

export type CreateProductInput = {
  organizationId: string;
  goodsCategoryId: string;
  nameEn: string;
  nameAm: string;
  primaryUnitId: string;
  brandNameEn?: string;
  brandNameAm?: string;
  descriptionEn?: string;
  descriptionAm?: string;
  manufacturerReference?: string;
  exciseRate?: number;
};

export type UpdateProductInput = {
  nameEn?: string;
  nameAm?: string;
  brandNameEn?: string;
  brandNameAm?: string;
  descriptionEn?: string;
  descriptionAm?: string;
  exciseRate?: number;
};

export type CreateVariantInput = {
  code: string;
  nameEn: string;
  nameAm: string;
  sku?: string;
  gtin?: string;
  volume?: number;
  unitId?: string;
  descriptionEn?: string;
  descriptionAm?: string;
};

const NO_PRODUCT_FILTERS: {
  status?: string;
  goodsCategoryId?: string;
  search?: string;
} = {};

export function listProducts(
  token: string,
  organizationId: string,
  filters: {
    status?: string;
    goodsCategoryId?: string;
    search?: string;
  } = NO_PRODUCT_FILTERS,
) {
  return listProductsCached(
    token,
    organizationId,
    filters.status ?? "",
    filters.goodsCategoryId ?? "",
    filters.search ?? "",
  );
}

const listProductsCached = cache(
  async (
    token: string,
    organizationId: string,
    status: string,
    goodsCategoryId: string,
    search: string,
  ) =>
    apiList<Product>(`/products/organization/${organizationId}`, {
      token,
      query: {
        status: status || undefined,
        goodsCategoryId: goodsCategoryId || undefined,
        search: search || undefined,
      },
    }),
);

export function listProductsPage(
  token: string,
  organizationId: string,
  filters: {
    status?: string;
    variantStatus?: string;
    goodsCategoryId?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  } = {},
): Promise<Paginated<Product>> {
  return apiPage<Product>(`/products/organization/${organizationId}`, {
    token,
    query: {
      status: filters.status,
      variantStatus: filters.variantStatus,
      goodsCategoryId: filters.goodsCategoryId,
      search: filters.search,
      page: filters.page,
      pageSize: filters.pageSize,
    },
  });
}

export const getProduct = cache(async function getProduct(
  token: string,
  id: string,
) {
  return apiRequest<Product>(`/products/${id}`, { token });
});

export function createProduct(token: string, input: CreateProductInput) {
  return apiRequest<Product>("/products", {
    method: "POST",
    token,
    body: input,
  });
}

export function updateProduct(
  token: string,
  id: string,
  input: UpdateProductInput,
) {
  return apiRequest<Product>(`/products/${id}`, {
    method: "PUT",
    token,
    body: input,
  });
}

export function submitProduct(token: string, id: string) {
  return apiRequest<Product>(`/products/${id}/submit`, {
    method: "POST",
    token,
  });
}

export function discontinueProduct(token: string, id: string) {
  return apiRequest<Product>(`/products/${id}/discontinue`, {
    method: "POST",
    token,
  });
}

export function approveProduct(token: string, id: string, reason?: string) {
  return apiRequest<Product>(`/products/${id}/approve`, {
    method: "POST",
    token,
    body: reason ? { reason } : undefined,
  });
}

export function rejectProduct(token: string, id: string, reason?: string) {
  return apiRequest<Product>(`/products/${id}/reject`, {
    method: "POST",
    token,
    body: reason ? { reason } : undefined,
  });
}

export function suspendProduct(token: string, id: string, reason?: string) {
  return apiRequest<Product>(`/products/${id}/suspend`, {
    method: "POST",
    token,
    body: reason ? { reason } : undefined,
  });
}

export function addProductVariant(
  token: string,
  id: string,
  input: CreateVariantInput,
) {
  return apiRequest<Product>(`/products/${id}/variants`, {
    method: "POST",
    token,
    body: input,
  });
}

export function addProductPackaging(
  token: string,
  id: string,
  input: {
    level: string;
    code: string;
    unitsPerParent?: number;
    widthMm?: number;
    heightMm?: number;
    depthMm?: number;
    netWeightG?: number;
    grossWeightG?: number;
  },
) {
  return apiRequest<Product>(`/products/${id}/packaging`, {
    method: "POST",
    token,
    body: input,
  });
}

export function updateProductVariant(
  token: string,
  id: string,
  variantId: string,
  input: {
    nameEn?: string;
    nameAm?: string;
    descriptionEn?: string;
    descriptionAm?: string;
    status?: string;
    volume?: number;
    sku?: string;
    gtin?: string;
  },
) {
  return apiRequest<Product>(`/products/${id}/variants/${variantId}`, {
    method: "PUT",
    token,
    body: input,
  });
}

export function updateProductPackaging(
  token: string,
  id: string,
  packagingId: string,
  input: {
    unitsPerParent?: number;
    status?: string;
    widthMm?: number;
    heightMm?: number;
    depthMm?: number;
    netWeightG?: number;
    grossWeightG?: number;
  },
) {
  return apiRequest<Product>(`/products/${id}/packaging/${packagingId}`, {
    method: "PUT",
    token,
    body: input,
  });
}
