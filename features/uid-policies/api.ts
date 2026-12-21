import "server-only";

import {
  createUidPolicy,
  getUidPolicy,
  listUidPolicies,
  listUidPoliciesPage,
  previewUidPolicy,
  type CreateUidPolicyInput,
} from "@/lib/api/uid";
import type { Paginated, UidPolicy } from "@/lib/api/types";
import {
  createUidPolicyInputSchema,
  listUidPoliciesQuerySchema,
  previewUidPolicyInputSchema,
  uidPolicySchema,
  type CreateUidPolicyInputValue,
  type ListUidPoliciesQuery,
  type PreviewUidPolicyInputValue,
} from "@/features/uid-policies/schemas";

function logUidPolicyParseFailure(scope: string, error: unknown) {
  console.error(`UID policy ${scope} failed schema parse`, error);
}

function keepUidPolicy(scope: string, policy: UidPolicy): UidPolicy {
  const parsed = uidPolicySchema.safeParse(policy);
  if (!parsed.success) {
    logUidPolicyParseFailure(scope, parsed.error.flatten());
  }
  return policy;
}

export async function listUidPoliciesForFeature(
  token: string,
  filters: ListUidPoliciesQuery | Record<string, unknown> = {},
): Promise<Paginated<UidPolicy>> {
  const query = listUidPoliciesQuerySchema.parse(filters);
  const page = await listUidPoliciesPage(token, {
    status: query.status,
    page: query.page,
    pageSize: query.pageSize,
  });
  const rows = query.organizationId
    ? page.data.filter((policy) => policy.organizationId === query.organizationId)
    : page.data;
  return {
    ...page,
    data: rows.map((policy) => keepUidPolicy("list row", policy)),
  };
}

export async function getUidPolicyForFeature(
  token: string,
  id: string,
): Promise<UidPolicy> {
  const policy = await getUidPolicy(token, id);
  return keepUidPolicy("detail", policy);
}

export async function listActiveUidPoliciesForFeature(
  token: string,
): Promise<UidPolicy[]> {
  const policies = await listUidPolicies(token, { status: "ACTIVE" });
  return policies.map((policy) => keepUidPolicy("active list", policy));
}

export async function listUidPoliciesAllForFeature(
  token: string,
): Promise<UidPolicy[]> {
  const policies = await listUidPolicies(token);
  return policies.map((policy) => keepUidPolicy("unpaged list", policy));
}

export function createUidPolicyForFeature(
  token: string,
  input: CreateUidPolicyInput | CreateUidPolicyInputValue,
) {
  return createUidPolicy(token, createUidPolicyInputSchema.parse(input));
}

export function previewUidPolicyForFeature(
  token: string,
  id: string,
  input: PreviewUidPolicyInputValue,
) {
  return previewUidPolicy(token, id, previewUidPolicyInputSchema.parse(input));
}

export {
  activateUidPolicy,
  approveUidPolicy,
  createUidPolicy,
  getUidPolicy,
  listUidPolicies,
  listUidPoliciesPage,
  previewUidPolicy,
  retireUidPolicy,
  submitUidPolicy,
  validateUidPolicy,
} from "@/lib/api/uid";
