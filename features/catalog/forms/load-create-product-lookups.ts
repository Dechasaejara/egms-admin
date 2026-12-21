"use server";

import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { getGoodsCategories, getUnitsOfMeasure } from "@/lib/api/reference";
import type { Organization, ReferenceItem, UnitOfMeasure } from "@/lib/api/types";
import { canCreateProduct } from "@/lib/auth/permissions";
import { requireAdminPortalSession } from "@/lib/dal";
import { query, type QueryResult } from "@/lib/query";

export type CreateProductLookups = {
  organizations: QueryResult<Organization[]>;
  categories: ReferenceItem[];
  units: UnitOfMeasure[];
};

export async function loadCreateProductLookups(): Promise<
  QueryResult<CreateProductLookups>
> {
  const session = await requireAdminPortalSession();
  if (!canCreateProduct(session.user)) {
    return {
      ok: false,
      error: {
        message: "Forbidden",
        code: "FORBIDDEN",
        status: 403,
      },
    };
  }

  const [organizations, categories, units] = await Promise.all([
    query((token) => listOrganizationsForScopePicker(token)),
    query((token) => getGoodsCategories(token)),
    query((token) => getUnitsOfMeasure(token)),
  ]);
  if (!categories.ok) return categories;
  if (!units.ok) return units;

  return {
    ok: true,
    data: {
      organizations,
      categories: categories.data,
      units: units.data,
    },
  };
}
