import "server-only";

import {
  createFacility,
  getFacility,
  listFacilitiesPage,
  type CreateFacilityInput,
} from "@/lib/api/facilities";
import {
  HEADER_ORGANIZATION_PAGE_SIZE,
  listOrganizationsForHeader,
} from "@/lib/api/organizations";
import type { Facility, Paginated } from "@/lib/api/types";
import {
  createFacilityInputSchema,
  listFacilitiesQuerySchema,
  facilitySchema,
  type ListFacilitiesQuery,
} from "@/features/facilities/schemas";

/** Bound all-orgs fan-out: at most this many orgs, and this many in flight. */
export const FACILITY_ALL_ORGS_FANOUT_CAP = HEADER_ORGANIZATION_PAGE_SIZE;
export const FACILITY_ALL_ORGS_CONCURRENCY = 4;
export const FACILITY_NESTED_LIST_LIMIT = 100;

function logFacilityParseFailure(scope: string, error: unknown) {
  console.error(`Facility ${scope} failed schema parse`, error);
}

function keepFacility(scope: string, facility: Facility): Facility {
  const parsed = facilitySchema.safeParse(facility);
  if (!parsed.success) {
    logFacilityParseFailure(scope, parsed.error.flatten());
  }
  return facility;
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

function paginateRows<T>(
  rows: T[],
  page: number,
  pageSize: number,
): Paginated<T> {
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

/**
 * Org-scoped: one gateway page (`page` + `limit`).
 * All-orgs: no documented GET `/facilities` platform list in `lib/api/facilities.ts`.
 * Bounded fan-out over the header org page (≤100), concurrency 4, first 100
 * rows per org, then slice locally. Never unbounded Promise.all over orgs.
 */
export async function listFacilitiesForFeature(
  token: string,
  filters: ListFacilitiesQuery | Record<string, unknown> = {},
): Promise<Paginated<Facility>> {
  const query = listFacilitiesQuerySchema.parse(filters);

  if (query.organizationId) {
    const page = await listFacilitiesPage(token, query.organizationId, {
      status: query.status,
      type: query.type,
      page: query.page,
      pageSize: query.pageSize,
    });
    return {
      ...page,
      data: page.data.map((facility) => keepFacility("list row", facility)),
    };
  }

  const organizations = (await listOrganizationsForHeader(token)).slice(
    0,
    FACILITY_ALL_ORGS_FANOUT_CAP,
  );
  const pages = await mapPool(
    organizations,
    FACILITY_ALL_ORGS_CONCURRENCY,
    (organization) =>
      listFacilitiesPage(token, organization.id, {
        status: query.status,
        type: query.type,
        page: 1,
        pageSize: FACILITY_NESTED_LIST_LIMIT,
      }),
  );
  const rows = pages.flatMap((page) =>
    page.data.map((facility) => keepFacility("list row", facility)),
  );
  return paginateRows(rows, query.page, query.pageSize);
}

export async function getFacilityForFeature(
  token: string,
  id: string,
): Promise<Facility> {
  const facility = await getFacility(token, id);
  return keepFacility("detail", facility);
}

export function createFacilityForFeature(
  token: string,
  input: CreateFacilityInput,
) {
  return createFacility(token, createFacilityInputSchema.parse(input));
}

export {
  createFacility,
  getFacility,
  listFacilitiesPage,
} from "@/lib/api/facilities";
