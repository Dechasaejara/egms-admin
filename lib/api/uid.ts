import "server-only";
import { randomUUID } from "crypto";
import { cache } from "react";
import { apiListAll, apiPage, apiRequest } from "@/lib/api/client";
import type { UidBatch, UidComponent, UidPolicy, UidValidationResult } from "@/lib/api/types";
import { normalizeUidBatch } from "@/lib/uid-batch";

export type CreateUidPolicyInput = {
  code: string;
  nameEn: string;
  nameAm: string;
  template: string;
  components: UidComponent[];
  organizationId?: string;
  productId?: string;
  markingTypeId?: string;
  priority?: number;
  validationRegex?: string;
  minLength?: number;
  maxLength?: number;
};

export function createUidPolicy(token: string, input: CreateUidPolicyInput) {
  return apiRequest<UidPolicy>("/admin/uid-policies", {
    method: "POST",
    token,
    body: input,
  });
}

const UID_LIST_STATUSES = ["DRAFT", "PENDING_APPROVAL", "ACTIVE", "RETIRED"] as const;

export function listUidPoliciesPage(
  token: string,
  filters: {
    status?: string;
    organizationId?: string;
    page?: number;
    pageSize?: number;
  } = {},
) {
  return apiPage<UidPolicy>("/admin/uid-policies", {
    token,
    query: {
      status: filters.status || undefined,
      organizationId: filters.organizationId || undefined,
      page: filters.page,
      pageSize: filters.pageSize,
    },
  });
}

export async function listUidPolicies(
  token: string,
  filters: { status?: string } = {},
) {
  if (filters.status) {
    return listUidPoliciesCached(token, filters.status);
  }
  const groups = await Promise.all(
    UID_LIST_STATUSES.map((status) => listUidPoliciesCached(token, status)),
  );
  const seen = new Set<string>();
  return groups.flat().filter((policy) => {
    if (seen.has(policy.id)) return false;
    seen.add(policy.id);
    return true;
  });
}

const listUidPoliciesCached = cache(async (token: string, status: string) =>
  apiListAll<UidPolicy>("/admin/uid-policies", {
    token,
    query: { status },
  }),
);

export const getUidPolicy = cache(async function getUidPolicy(
  token: string,
  id: string,
) {
  return apiRequest<UidPolicy>(`/admin/uid-policies/${id}`, { token });
});

export function validateUidPolicy(token: string, id: string) {
  return apiRequest<UidValidationResult>(`/admin/uid-policies/${id}/validate`, {
    method: "POST",
    token,
  });
}

export function submitUidPolicy(token: string, id: string) {
  return apiRequest<UidPolicy>(`/admin/uid-policies/${id}/submit`, {
    method: "POST",
    token,
  });
}

export function approveUidPolicy(token: string, id: string) {
  return apiRequest<UidPolicy>(`/admin/uid-policies/${id}/approve`, {
    method: "POST",
    token,
  });
}

export function activateUidPolicy(token: string, id: string) {
  return apiRequest<UidPolicy>(`/admin/uid-policies/${id}/activate`, {
    method: "POST",
    token,
  });
}

export function retireUidPolicy(token: string, id: string) {
  return apiRequest<UidPolicy>(`/admin/uid-policies/${id}/retire`, {
    method: "POST",
    token,
  });
}

export function previewUidPolicy(
  token: string,
  id: string,
  input: {
    organizationCode: string;
    productCode: string;
    facilityCode: string;
    markingTypeCode: string;
    count?: number;
  },
) {
  return apiRequest<unknown>(`/admin/uid-policies/${id}/preview`, {
    method: "POST",
    token,
    body: input,
  });
}

export async function generateUidBatch(
  token: string,
  input: {
    stampBatchId: string;
    serializationRuleId?: string;
    quantity?: number | "max";
  },
  idempotencyKey?: string,
) {
  const raw = await apiRequest<unknown>("/admin/uid-batches/generate", {
    method: "POST",
    token,
    body: input,
    idempotencyKey: idempotencyKey ?? randomUUID(),
  });
  return normalizeUidBatch(raw);
}

export async function getUidBatch(token: string, id: string) {
  const raw = await apiRequest<unknown>(`/admin/uid-batches/${id}`, { token });
  return normalizeUidBatch(raw) as UidBatch;
}

export function retryUidBatch(token: string, id: string) {
  return apiRequest<unknown>(`/admin/uid-batches/${id}/retry`, {
    method: "POST",
    token,
  });
}
