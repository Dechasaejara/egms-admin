import "server-only";

import { apiPage } from "@/lib/api/client";
import {
  createLicenseApplication,
  getLicense,
  getLicenseApplication,
  listLicenseTypes,
} from "@/lib/api/licenses";
import {
  HEADER_ORGANIZATION_PAGE_SIZE,
  listOrganizationsForHeader,
} from "@/lib/api/organizations";
import type {
  IssuedLicense,
  LicenseApplication,
  LicenseType,
  Paginated,
} from "@/lib/api/types";
import {
  attachLicenseApplicationDocumentsInputSchema,
  createLicenseApplicationInputSchema,
  issuedLicenseSchema,
  licenseApplicationSchema,
  listIssuedLicensesQuerySchema,
  listLicenseApplicationsQuerySchema,
  type CreateLicenseApplicationInputValue,
  type ListIssuedLicensesQuery,
  type ListLicenseApplicationsQuery,
} from "@/features/licenses/schemas";

/** Bound all-orgs fan-out: at most this many orgs, and this many in flight. */
export const LICENSE_ALL_ORGS_FANOUT_CAP = HEADER_ORGANIZATION_PAGE_SIZE;
export const LICENSE_ALL_ORGS_CONCURRENCY = 4;
export const LICENSE_NESTED_LIST_LIMIT = 100;

function logLicenseParseFailure(scope: string, error: unknown) {
  console.error(`License ${scope} failed schema parse`, error);
}

function keepLicenseApplication(
  scope: string,
  application: LicenseApplication,
): LicenseApplication {
  const parsed = licenseApplicationSchema.safeParse(application);
  if (!parsed.success) {
    logLicenseParseFailure(scope, parsed.error.flatten());
  }
  return application;
}

function keepIssuedLicense(scope: string, license: IssuedLicense): IssuedLicense {
  const parsed = issuedLicenseSchema.safeParse(license);
  if (!parsed.success) {
    logLicenseParseFailure(scope, parsed.error.flatten());
  }
  return license;
}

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

function paginateRows<T>(rows: T[], page: number, pageSize: number): Paginated<T> {
  const totalItems = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize) || 1);
  const currentPage = Math.min(Math.max(page, 1), totalPages);
  const start = (currentPage - 1) * pageSize;
  return {
    data: rows.slice(start, start + pageSize),
    pageInfo: {
      currentPage,
      pageSize,
      totalPages,
      totalItems,
      hasNextPage: currentPage < totalPages,
      hasPreviousPage: currentPage > 1,
    },
  };
}

function emptyPage<T>(page: number, pageSize: number): Paginated<T> {
  return paginateRows([], page, pageSize);
}

/**
 * Gateway list: GET `/organizations/{organizationId}/license-applications`
 * with `page` + `limit`. `pageSize` is the UI alias; the wire query uses `limit`.
 */
export function listLicenseApplicationsPage(
  token: string,
  organizationId: string,
  filters: {
    status?: string;
    page?: number;
    pageSize?: number;
  } = {},
): Promise<Paginated<LicenseApplication>> {
  return apiPage<LicenseApplication>(
    `/organizations/${organizationId}/license-applications`,
    {
      token,
      query: {
        status: filters.status,
        page: filters.page ?? 1,
        limit: filters.pageSize ?? 20,
      },
    },
  );
}

/**
 * Gateway list: GET `/organizations/{organizationId}/licenses`
 * with `page` + `limit`.
 */
export function listIssuedLicensesPage(
  token: string,
  organizationId: string,
  filters: {
    status?: string;
    page?: number;
    pageSize?: number;
  } = {},
): Promise<Paginated<IssuedLicense>> {
  return apiPage<IssuedLicense>(`/organizations/${organizationId}/licenses`, {
    token,
    query: {
      status: filters.status,
      page: filters.page ?? 1,
      limit: filters.pageSize ?? 20,
    },
  });
}

async function listForOrganizations<T>(
  token: string,
  organizationId: string | undefined,
  page: number,
  pageSize: number,
  loadOrgPage: (
    orgId: string,
    orgPage: number,
    orgLimit: number,
  ) => Promise<Paginated<T>>,
): Promise<Paginated<T>> {
  if (organizationId) {
    return loadOrgPage(organizationId, page, pageSize);
  }

  const organizations = (await listOrganizationsForHeader(token)).slice(
    0,
    LICENSE_ALL_ORGS_FANOUT_CAP,
  );
  if (!organizations.length) return emptyPage(page, pageSize);

  const pages = await mapPool(
    organizations,
    LICENSE_ALL_ORGS_CONCURRENCY,
    (organization) =>
      loadOrgPage(organization.id, 1, LICENSE_NESTED_LIST_LIMIT),
  );
  return paginateRows(
    pages.flatMap((result) => result.data),
    page,
    pageSize,
  );
}

/**
 * Org-scoped: one gateway page (`page` + `limit`).
 * All-orgs: no documented GET `/license-applications` platform list in
 * `lib/api/licenses.ts`. Bounded fan-out over the header org page (≤100),
 * concurrency 4, first 100 rows per org, then slice locally.
 */
export async function listLicenseApplicationsForFeature(
  token: string,
  filters: ListLicenseApplicationsQuery | Record<string, unknown> = {},
): Promise<Paginated<LicenseApplication>> {
  const query = listLicenseApplicationsQuerySchema.parse(filters);
  const page = await listForOrganizations(
    token,
    query.organizationId,
    query.page,
    query.pageSize,
    (organizationId, orgPage, orgLimit) =>
      listLicenseApplicationsPage(token, organizationId, {
        status: query.status,
        page: orgPage,
        pageSize: orgLimit,
      }),
  );
  return {
    ...page,
    data: page.data.map((row) => keepLicenseApplication("application list row", row)),
  };
}

export async function listIssuedLicensesForFeature(
  token: string,
  filters: ListIssuedLicensesQuery | Record<string, unknown> = {},
): Promise<Paginated<IssuedLicense>> {
  const query = listIssuedLicensesQuerySchema.parse(filters);
  const page = await listForOrganizations(
    token,
    query.organizationId,
    query.page,
    query.pageSize,
    (organizationId, orgPage, orgLimit) =>
      listIssuedLicensesPage(token, organizationId, {
        status: query.status,
        page: orgPage,
        pageSize: orgLimit,
      }),
  );
  return {
    ...page,
    data: page.data.map((row) => keepIssuedLicense("issued list row", row)),
  };
}

async function countForOrganizations(
  token: string,
  organizationId: string | undefined,
  loadOrgPage: (orgId: string) => Promise<Paginated<unknown>>,
): Promise<number> {
  if (organizationId) {
    const page = await loadOrgPage(organizationId);
    return page.pageInfo.totalItems;
  }

  const organizations = (await listOrganizationsForHeader(token)).slice(
    0,
    LICENSE_ALL_ORGS_FANOUT_CAP,
  );
  if (!organizations.length) return 0;

  const pages = await mapPool(
    organizations,
    LICENSE_ALL_ORGS_CONCURRENCY,
    (organization) => loadOrgPage(organization.id),
  );
  return pages.reduce((sum, page) => sum + page.pageInfo.totalItems, 0);
}

export async function countLicenseApplicationsForFeature(
  token: string,
  filters: {
    organizationId?: string;
    status?: ListLicenseApplicationsQuery["status"];
  } = {},
): Promise<number> {
  const query = listLicenseApplicationsQuerySchema.parse({
    ...filters,
    page: 1,
    pageSize: 1,
  });
  return countForOrganizations(token, query.organizationId, (organizationId) =>
    listLicenseApplicationsPage(token, organizationId, {
      status: query.status,
      page: 1,
      pageSize: 1,
    }),
  );
}

export async function countIssuedLicensesForFeature(
  token: string,
  filters: {
    organizationId?: string;
    status?: ListIssuedLicensesQuery["status"];
  } = {},
): Promise<number> {
  const query = listIssuedLicensesQuerySchema.parse({
    ...filters,
    page: 1,
    pageSize: 1,
  });
  return countForOrganizations(token, query.organizationId, (organizationId) =>
    listIssuedLicensesPage(token, organizationId, {
      status: query.status,
      page: 1,
      pageSize: 1,
    }),
  );
}

export async function getLicenseApplicationForFeature(
  token: string,
  id: string,
): Promise<LicenseApplication> {
  const application = await getLicenseApplication(token, id);
  return keepLicenseApplication("application detail", application);
}

export async function getLicenseForFeature(
  token: string,
  id: string,
): Promise<IssuedLicense> {
  const license = await getLicense(token, id);
  return keepIssuedLicense("issued detail", license);
}

export function createLicenseApplicationForFeature(
  token: string,
  input: CreateLicenseApplicationInputValue,
) {
  return createLicenseApplication(
    token,
    createLicenseApplicationInputSchema.parse(input),
  );
}

export function parseAttachLicenseDocumentsForFeature(input: unknown) {
  return attachLicenseApplicationDocumentsInputSchema.parse(input);
}

export async function listLicenseTypesForFeature(
  token: string,
): Promise<LicenseType[]> {
  return listLicenseTypes(token);
}

export {
  createLicenseApplication,
  getLicense,
  getLicenseApplication,
  listLicenseTypes,
} from "@/lib/api/licenses";
