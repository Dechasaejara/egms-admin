import "server-only";
import {
  HEADER_ORGANIZATION_PAGE_SIZE,
  listOrganizationsForHeader,
} from "@/lib/api/organizations";
import { listFacilities } from "@/lib/api/facilities";
import {
  getStampOrder,
  listStampBatchesPage,
  listStampOrders,
  listStampOrdersPage,
  listStampReturns,
  listStamps,
  type StampBatchListFilters,
} from "@/lib/api/stamps";
import type { Paginated } from "@/lib/api/types";
import { ApiError } from "@/lib/api/client";
import type {
  Facility,
  IssuedLicense,
  LicenseApplication,
  Product,
  Stamp,
  StampBatch,
  StampOrder,
} from "@/lib/api/types";
import { listLicenseApplications, listLicenses } from "@/lib/api/licenses";
import { listProducts } from "@/lib/api/products";
import { collectIssuableBatches, collectStampBatches } from "@/lib/uid-policy";
import {
  batchesFromStampOrder,
  enrichIssuableStampBatchFromListPayload,
  enrichStampBatchForMatching,
  stampBatchListRowNeedsOrderFetch,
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
  const detailed = await Promise.all(
    pending.map(async (order) => {
      try {
        return await getStampOrder(token, order.id);
      } catch {
        return order;
      }
    }),
  );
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

async function listStampBatchesFromApprovedOrdersPage(
  token: string,
  organizationId: string,
  filters: StampBatchListFilters = {},
): Promise<Paginated<IssuableStampBatch>> {
  const { page, pageSize, status, ...rest } = filters;
  const ordersPage = await listStampOrdersPage(token, organizationId, {
    status: status ?? "APPROVED",
    page,
    pageSize,
  });
  const detailed = await loadStampBatchesForOrders(token, ordersPage.data);
  let batches = enrichStampBatches(detailed);
  if (status && status.toUpperCase() !== "APPROVED") {
    const wanted = status.toUpperCase();
    batches = batches.filter((batch) => (batch.status ?? "").toUpperCase() === wanted);
  }
  if (rest.stampOrderId) {
    batches = batches.filter((batch) => batch.stampOrderId === rest.stampOrderId);
  }
  return {
    data: batches,
    pageInfo: ordersPage.pageInfo,
  };
}

export async function listStampBatchesPageScoped(
  token: string,
  organizationId: string,
  filters: StampBatchListFilters = {},
): Promise<Paginated<IssuableStampBatch>> {
  try {
    const page = await listStampBatchesPage(token, organizationId, filters);
    let rows = page.data.map((batch) =>
      enrichIssuableStampBatchFromListPayload(batch, organizationId, batch),
    );
    const orderIds = [
      ...new Set(
        rows
          .filter(stampBatchListRowNeedsOrderFetch)
          .map((batch) => batch.stampOrderId)
          .filter((id): id is string => Boolean(id)),
      ),
    ];
    if (orderIds.length) {
      const orders = await Promise.all(
        orderIds.map((id) => getStampOrder(token, id).catch(() => null)),
      );
      const orderById = new Map(
        orders
          .filter((order): order is StampOrder => Boolean(order))
          .map((order) => [order.id, order]),
      );
      rows = rows.map((batch) => {
        if (!stampBatchListRowNeedsOrderFetch(batch) || !batch.stampOrderId) {
          return batch;
        }
        const order = orderById.get(batch.stampOrderId);
        return order ? enrichStampBatchForMatching(batch, order) : batch;
      });
    }
    return {
      data: rows,
      pageInfo: page.pageInfo,
    };
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 404 || error.code === "NOT_FOUND")
    ) {
      return listStampBatchesFromApprovedOrdersPage(token, organizationId, filters);
    }
    throw error;
  }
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
