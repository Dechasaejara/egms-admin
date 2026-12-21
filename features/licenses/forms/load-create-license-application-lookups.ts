"use server";

import { listFacilitiesPage } from "@/lib/api/facilities";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { listProductsPage } from "@/lib/api/products";
import type {
  Facility,
  LicenseType,
  Organization,
  Product,
} from "@/lib/api/types";
import { canCreateLicense, canReadLicense } from "@/lib/auth/permissions";
import { requireAdminPortalSession } from "@/lib/dal";
import { query, type QueryResult } from "@/lib/query";
import {
  LICENSE_ALL_ORGS_CONCURRENCY,
  LICENSE_ALL_ORGS_FANOUT_CAP,
  LICENSE_NESTED_LIST_LIMIT,
  listLicenseTypesForFeature,
} from "@/features/licenses/api";

export type CreateLicenseApplicationLookups = {
  organizations: QueryResult<Organization[]>;
  licenseTypes: QueryResult<LicenseType[]>;
  facilities: Facility[];
  products: Product[];
};

async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  mapper: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await mapper(items[index]);
    }
  }
  const workers = Math.min(concurrency, items.length);
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return results;
}

async function loadBoundedOrgRows<T>(
  token: string,
  organizations: Organization[],
  loadPage: (organizationId: string) => Promise<{ data: T[] }>,
): Promise<T[]> {
  const scoped = organizations.slice(0, LICENSE_ALL_ORGS_FANOUT_CAP);
  const pages = await mapPool(scoped, LICENSE_ALL_ORGS_CONCURRENCY, (organization) =>
    loadPage(organization.id),
  );
  return pages.flatMap((page) => page.data);
}

export async function loadCreateLicenseApplicationLookups(): Promise<
  QueryResult<CreateLicenseApplicationLookups>
> {
  const session = await requireAdminPortalSession();
  if (!canReadLicense(session.user) || !canCreateLicense(session.user)) {
    return {
      ok: false,
      error: {
        message: "Forbidden",
        code: "FORBIDDEN",
        status: 403,
      },
    };
  }

  const [organizations, licenseTypes] = await Promise.all([
    query((token) => listOrganizationsForScopePicker(token)),
    query((token) => listLicenseTypesForFeature(token)),
  ]);

  const orgRows = organizations.ok
    ? organizations.data.slice(0, LICENSE_ALL_ORGS_FANOUT_CAP)
    : [];

  const [facilities, products] = await Promise.all([
    query((token) =>
      loadBoundedOrgRows(token, orgRows, (organizationId) =>
        listFacilitiesPage(token, organizationId, {
          status: "ACTIVE",
          page: 1,
          pageSize: LICENSE_NESTED_LIST_LIMIT,
        }),
      ),
    ),
    query((token) =>
      loadBoundedOrgRows(token, orgRows, (organizationId) =>
        listProductsPage(token, organizationId, {
          status: "ACTIVE",
          page: 1,
          pageSize: LICENSE_NESTED_LIST_LIMIT,
        }),
      ),
    ),
  ]);

  return {
    ok: true,
    data: {
      organizations,
      licenseTypes,
      facilities: facilities.ok ? facilities.data : [],
      products: products.ok ? products.data : [],
    },
  };
}
