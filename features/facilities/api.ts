import "server-only";
import type { AuthUser, Facility, Organization, Paginated, Product, ProductionLine, ProductionRun, ProductionRunReconciliation } from "@/lib/api/types";
import type { FeatureResult, QueryResult } from "@/lib/query";
import { createFacilityInputSchema, facilitySchema, listFacilitiesQuerySchema, type ListFacilitiesQuery } from "@/features/facilities/schemas";
import { normalizeStatus } from "@/features/workflows/workflow";
import { createFacility, getFacility, listFacilitiesPage, type CreateFacilityInput } from "@/lib/api/facilities";
import { HEADER_ORGANIZATION_PAGE_SIZE, getOrganization, listOrganizationsForHeader } from "@/lib/api/organizations";
import { getProductionLine, listProductionLinesPage } from "@/lib/api/production-lines";
import { getProductionRun, getProductionRunReconciliation, listProductionRunsPage } from "@/lib/api/production-runs";
import { getProduct, listProducts } from "@/lib/api/products";
import { canApproveFacility, canCreateProductionLine, canCreateProductionRun, canReadFacility, canReadProductionRun, canUpdateFacility, canUpdateProductionLine, canUpdateProductionRun } from "@/lib/auth/permissions";
import { query, queryRecord } from "@/lib/query";
import { notFound } from "next/navigation";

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

export type FacilityDetailModel = {
  facility: Facility;
  organization: QueryResult<Organization> | null;
  productionLines: QueryResult<ProductionLine[]>;
  canUpdate: boolean;
  canApprove: boolean;
  canCreateLine: boolean;
};

export async function loadFacilityDetailModel(
  id: string,
  actor: AuthUser,
): Promise<FeatureResult<FacilityDetailModel>> {
  if (!canReadFacility(actor)) {
    return { kind: "forbidden" };
  }

  const facility = await queryRecord((token) => getFacilityForFeature(token, id));
  if (!facility.ok) {
    return { kind: "error", error: facility.error };
  }

  const site = facility.data;
  const [organization, productionLinesPage] = await Promise.all([
    site.organizationId
      ? queryRecord((token) => getOrganization(token, site.organizationId))
      : Promise.resolve(null),
    query((token) =>
      listProductionLinesPage(token, id, {
        page: 1,
        pageSize: FACILITY_NESTED_LIST_LIMIT,
      }),
    ),
  ]);

  const productionLines: QueryResult<ProductionLine[]> = productionLinesPage.ok
    ? { ok: true, data: productionLinesPage.data.data }
    : productionLinesPage;

  return {
    kind: "ok",
    data: {
      facility: site,
      organization,
      productionLines,
      canUpdate: canUpdateFacility(actor),
      canApprove: canApproveFacility(actor),
      canCreateLine: canCreateProductionLine(actor),
    },
  };
}

export type FacilityProductionLineModel = {
  facility: Facility;
  line: ProductionLine;
  productionRuns: QueryResult<ProductionRun[]>;
  products: QueryResult<Product[]>;
  canUpdate: boolean;
  canCreateRun: boolean;
};

export async function loadFacilityProductionLineModel(
  facilityId: string,
  lineId: string,
  actor: AuthUser,
): Promise<FeatureResult<FacilityProductionLineModel>> {
  if (!canReadFacility(actor)) {
    return { kind: "forbidden" };
  }

  const [facility, line] = await Promise.all([
    queryRecord((token) => getFacilityForFeature(token, facilityId)),
    queryRecord((token) => getProductionLine(token, lineId)),
  ]);
  if (!facility.ok) return { kind: "error", error: facility.error };
  if (!line.ok) return { kind: "error", error: line.error };
  if (line.data.facilityId !== facilityId) notFound();

  const lineActive = normalizeStatus(line.data.status) === "ACTIVE";
  const [productionRunsPage, products] = await Promise.all([
    query((token) =>
      listProductionRunsPage(token, lineId, {
        page: 1,
        pageSize: FACILITY_NESTED_LIST_LIMIT,
      }),
    ),
    lineActive
      ? query((token) =>
          listProducts(token, facility.data.organizationId, { status: "ACTIVE" }),
        )
      : Promise.resolve({ ok: true as const, data: [] as Product[] }),
  ]);

  const productionRuns: QueryResult<ProductionRun[]> = productionRunsPage.ok
    ? { ok: true, data: productionRunsPage.data.data }
    : productionRunsPage;

  return {
    kind: "ok",
    data: {
      facility: facility.data,
      line: line.data,
      productionRuns,
      products,
      canUpdate: canUpdateProductionLine(actor),
      canCreateRun: canCreateProductionRun(actor),
    },
  };
}

export type FacilityProductionRunModel = {
  facility: Facility;
  line: ProductionLine;
  run: ProductionRun;
  product: QueryResult<Pick<Product, "id" | "nameEn" | "nameAm">>;
  reconciliation: QueryResult<ProductionRunReconciliation> | null;
  canUpdate: boolean;
};

export async function loadFacilityProductionRunModel(
  facilityId: string,
  lineId: string,
  runId: string,
  actor: AuthUser,
): Promise<FeatureResult<FacilityProductionRunModel>> {
  if (!canReadFacility(actor)) {
    return { kind: "forbidden" };
  }

  const [facility, line, run] = await Promise.all([
    queryRecord((token) => getFacilityForFeature(token, facilityId)),
    queryRecord((token) => getProductionLine(token, lineId)),
    queryRecord((token) => getProductionRun(token, runId)),
  ]);
  if (!facility.ok) return { kind: "error", error: facility.error };
  if (!line.ok) return { kind: "error", error: line.error };
  if (!run.ok) return { kind: "error", error: run.error };

  if (line.data.facilityId !== facilityId || run.data.productionLineId !== lineId) {
    notFound();
  }

  const status = normalizeStatus(run.data.status);
  const showReconciliation = ["RUNNING", "PAUSED", "COMPLETED"].includes(status);
  const reconciliation =
    showReconciliation && canReadProductionRun(actor)
      ? await query((token) => getProductionRunReconciliation(token, runId))
      : null;

  const product = run.data.product
    ? { ok: true as const, data: run.data.product }
    : await queryRecord((token) => getProduct(token, run.data.productId));

  return {
    kind: "ok",
    data: {
      facility: facility.data,
      line: line.data,
      run: run.data,
      product,
      reconciliation,
      canUpdate: canUpdateProductionRun(actor),
    },
  };
}
