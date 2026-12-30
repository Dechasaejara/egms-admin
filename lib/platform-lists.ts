import "server-only";
import {
  HEADER_ORGANIZATION_PAGE_SIZE,
  listOrganizationsForHeader,
} from "@/lib/api/organizations";
import { listFacilities } from "@/lib/api/facilities";
import {
  getStampOrder,
  listStampOrders,
  listStampOrdersPage,
  listStampReturns,
  listStamps,
  type StampBatchListFilters,
} from "@/lib/api/stamps";
import type { Paginated } from "@/lib/api/types";
import type {
  Facility,
  IssuedLicense,
  LicenseApplication,
  Product,
  Stamp,
  StampBatch,
  StampOrder,
} from "@/lib/api/types";
import { listLicenseApplications, listLicenses } from "@/features/licenses/api";
import { listProducts } from "@/lib/api/products";
import { collectIssuableBatches, collectStampBatches } from "@/lib/uid-policy";
import { mapPool } from "@/lib/map-pool";
import {
  batchesFromStampOrder,
  enrichStampBatchForMatching,
} from "@/lib/uid-batch";

export type IssuableStampBatch = StampBatch & {
  organizationId?: string;
  stampOrderId?: string;
  orderNumber?: string;
  productNameEn?: string;
  productNameAm?: string;
  markingNameEn?: string;
  markingNameAm?: string;
};

function batchesFromOrder(order: StampOrder) {
  return batchesFromStampOrder(order);
}

function enrichIssuableBatches(orders: StampOrder[]): IssuableStampBatch[] {
  const batches = collectIssuableBatches(orders);
  const meta = new Map<string, StampOrder>();
  for (const order of orders) {
    for (const batch of batchesFromOrder(order)) {
      meta.set(batch.id, order);
    }
  }
  return batches.map((batch) => {
    const order = meta.get(batch.id);
    return order ? enrichStampBatchForMatching(batch, order) : batch;
  });
}

async function loadStampBatchesForOrders(token: string, orders: StampOrder[]) {
  const ready = orders.filter((order) => batchesFromOrder(order).length > 0);
  const pending = orders.filter((order) => batchesFromOrder(order).length === 0);
  if (!pending.length) return ready;
  const detailed = await mapPool(pending, 3, async (order) => {
    try {
      return await getStampOrder(token, order.id);
    } catch {
      return order;
    }
  });
  return [...ready, ...detailed];
}

function enrichStampBatches(orders: StampOrder[]): IssuableStampBatch[] {
  const batches = collectStampBatches(orders);
  const meta = new Map<string, StampOrder>();
  for (const order of orders) {
    for (const batch of batchesFromOrder(order)) {
      meta.set(batch.id, order);
    }
  }
  return batches.map((batch) => {
    const order = meta.get(batch.id);
    return order ? enrichStampBatchForMatching(batch, order) : batch;
  });
}

async function loadIssuableBatchesForOrders(token: string, orders: StampOrder[]) {
  const detailed = await loadStampBatchesForOrders(token, orders);
  return enrichIssuableBatches(detailed);
}

export async function listAllStampBatchesForUid(
  token: string,
  organizationId?: string,
) {
  const orders = await listAllStampOrders(token, {
    organizationId,
    status: "APPROVED",
  });
  const detailed = await loadStampBatchesForOrders(token, orders);
  return byRecent(enrichStampBatches(detailed));
}

/**
 * OpenAPI has no `GET /organizations/{organizationId}/stamp-batches`. Batches
 * come from APPROVED stamp orders, paged by order; `status` and
 * `stampOrderId` narrow the batches of the returned orders.
 */
export async function listStampBatchesPageScoped(
  token: string,
  organizationId: string,
  filters: StampBatchListFilters = {},
): Promise<Paginated<IssuableStampBatch>> {
  const { page, pageSize, status, stampOrderId } = filters;
  const ordersPage = await listStampOrdersPage(token, organizationId, {
    status: "APPROVED",
    page,
    pageSize,
  });
  const detailed = await loadStampBatchesForOrders(token, ordersPage.data);
  let batches = enrichStampBatches(detailed);
  if (status) {
    const wanted = status.toUpperCase();
    batches = batches.filter((batch) => (batch.status ?? "").toUpperCase() === wanted);
  }
  if (stampOrderId) {
    batches = batches.filter((batch) => batch.stampOrderId === stampOrderId);
  }
  return {
    data: batches,
    pageInfo: ordersPage.pageInfo,
  };
}

async function organizationIds(token: string) {
  const orgs = await listOrganizationsForHeader(token);
  return orgs.map((org) => org.id).slice(0, HEADER_ORGANIZATION_PAGE_SIZE);
}

async function flattenByOrg<T>(
  token: string,
  load: (token: string, organizationId: string) => Promise<T[]>,
) {
  const ids = await organizationIds(token);
  const groups = await Promise.all(
    ids.map((id) => load(token, id).catch(() => [] as T[])),
  );
  return groups.flat();
}

function byRecent<T extends { createdAt?: string }>(rows: T[]) {
  return [...rows].sort((left, right) =>
    (right.createdAt ?? "").localeCompare(left.createdAt ?? ""),
  );
}

type OrgListFilters = {
  status?: string;
  organizationId?: string;
};

async function loadForOrganizations<T>(
  token: string,
  organizationId: string | undefined,
  load: (token: string, orgId: string) => Promise<T[]>,
) {
  if (organizationId) {
    return load(token, organizationId).catch(() => [] as T[]);
  }
  return flattenByOrg(token, load);
}

export async function listAllStampOrders(
  token: string,
  filters: OrgListFilters = {},
) {
  const { organizationId, ...rest } = filters;
  const rows = await loadForOrganizations(token, organizationId, (t, orgId) =>
    listStampOrders(t, orgId, rest),
  );
  return byRecent(rows);
}

export async function listAllStamps(
  token: string,
  filters: OrgListFilters = {},
) {
  const { organizationId, ...rest } = filters;
  const rows = await loadForOrganizations(token, organizationId, (t, orgId) =>
    listStamps(t, orgId, rest),
  );
  return byRecent(rows as Stamp[]);
}

export async function listAllStampReturns(
  token: string,
  filters: OrgListFilters = {},
) {
  const { organizationId, ...rest } = filters;
  return loadForOrganizations(token, organizationId, (t, orgId) =>
    listStampReturns(t, orgId, rest),
  );
}

export async function listAllFacilities(
  token: string,
  filters: { organizationId?: string; status?: string; type?: string } = {},
) {
  const { organizationId, status, type } = filters;
  const rows = await loadForOrganizations(token, organizationId, (t, orgId) =>
    listFacilities(t, orgId, { status, type }),
  );
  return rows as Facility[];
}

export async function listAllProducts(token: string, organizationId?: string) {
  const rows = await loadForOrganizations(token, organizationId, (t, orgId) =>
    listProducts(t, orgId),
  );
  return rows as Product[];
}

export async function listAllLicenseApplications(
  token: string,
  filters: OrgListFilters = {},
) {
  const { organizationId, ...rest } = filters;
  const rows = await loadForOrganizations(token, organizationId, (t, orgId) =>
    listLicenseApplications(t, orgId, rest),
  );
  return byRecent(rows as LicenseApplication[]);
}

export async function listAllLicenses(
  token: string,
  filters: OrgListFilters = {},
) {
  const { organizationId, ...rest } = filters;
  const rows = await loadForOrganizations(token, organizationId, (t, orgId) =>
    listLicenses(t, orgId, rest),
  );
  return rows as IssuedLicense[];
}

export async function listAllIssuableStampBatches(token: string) {
  const orders = await listAllStampOrders(token, { status: "APPROVED" });
  return loadIssuableBatchesForOrders(token, orders);
}

export async function listIssuableStampBatchesForOrg(
  token: string,
  organizationId: string,
) {
  const orders = await listStampOrders(token, organizationId, {
    status: "APPROVED",
  });
  return loadIssuableBatchesForOrders(token, orders);
}
