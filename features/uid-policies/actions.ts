"use server";

import { getMarkingTypes } from "@/lib/api/reference";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { listProducts } from "@/lib/api/products";
import { canCreateUid } from "@/lib/auth/permissions";
import { requireAdminPortalSession, withAccessToken } from "@/lib/dal"; // pragma: allowlist secret
import type { Organization, Product, ReferenceItem } from "@/lib/api/types";
import { query, type QueryResult } from "@/lib/query";

export type UidPolicyCreateLookups = {
  organizations: QueryResult<Organization[]>;
  markingTypes: QueryResult<ReferenceItem[]>;
};

export async function loadUidPolicyCreateLookups(): Promise<
  QueryResult<UidPolicyCreateLookups>
> {
  const session = await requireAdminPortalSession(); // pragma: allowlist secret
  if (!canCreateUid(session.user)) {
    return {
      ok: false,
      error: { message: "Forbidden", code: "FORBIDDEN", status: 403 },
    };
  }
  const [organizations, markingTypes] = await Promise.all([
    query((token) => listOrganizationsForScopePicker(token)),
    query((token) => getMarkingTypes(token)),
  ]);
  if (!markingTypes.ok) return markingTypes;
  return { ok: true, data: { organizations, markingTypes } };
}

export async function loadUidPolicyFormProducts(
  organizationId: string,
): Promise<Product[]> {
  if (!organizationId) return [];
  const session = await requireAdminPortalSession(); // pragma: allowlist secret
  if (!canCreateUid(session.user)) return [];
  try {
    return await withAccessToken((token) =>
      listProducts(token, organizationId, { status: "ACTIVE" }),
    );
  } catch {
    return [];
  }
}
