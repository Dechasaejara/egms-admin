import "server-only";
import { listOrganizations } from "@/lib/api/organizations";
import { listFacilities } from "@/lib/api/facilities";
import {
  getStampOrder,
  listStampOrders,
  listStampReturns,
  listStamps,
} from "@/lib/api/stamps";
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
import { collectIssuableBatches } from "@/lib/uid-policy";

export type IssuableStampBatch = StampBatch & {
  organizationId?: string;
  stampOrderId?: string;
  orderNumber?: string;
};

function batchesFromOrder(order: StampOrder) {
  return [
    ...(order.batches ?? []),
    ...(order.items ?? []).flatMap((item) => item.batches ?? []),
  ];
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
    return {
      ...batch,
      organizationId: order?.organizationId,
      stampOrderId: order?.id ?? batch.stampOrderId,
      orderNumber: order?.orderNumber,
    };
  });
}

async function loadIssuableBatchesForOrders(token: string, orders: StampOrder[]) {
  const detailed = await Promise.all(
    orders.map(async (order) => {
      if (batchesFromOrder(order).length) return order;
      try {
        return await getStampOrder(token, order.id);
      } catch {
        return order;
      }
    }),
  );
  return enrichIssuableBatches(detailed);
}

async function organizationIds(token: string) {
  const orgs = await listOrganizations(token);
  return orgs.map((org) => org.id);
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

export async function listAllStampOrders(
  token: string,
  filters: { status?: string } = {},
) {
  const rows = await flattenByOrg(token, (t, orgId) =>
    listStampOrders(t, orgId, filters),
  );
  return byRecent(rows);
}

export async function listAllStamps(
  token: string,
  filters: { status?: string } = {},
) {
  const rows = await flattenByOrg(token, (t, orgId) =>
    listStamps(t, orgId, filters),
  );
  return byRecent(rows as Stamp[]);
}

export async function listAllStampReturns(
  token: string,
  filters: { status?: string } = {},
) {
  return flattenByOrg(token, (t, orgId) => listStampReturns(t, orgId, filters));
}

export async function listAllFacilities(token: string) {
  const rows = await flattenByOrg(token, (t, orgId) => listFacilities(t, orgId));
  return rows as Facility[];
}

export async function listAllProducts(token: string) {
  const rows = await flattenByOrg(token, (t, orgId) => listProducts(t, orgId));
  return rows as Product[];
}

export async function listAllLicenseApplications(
  token: string,
  filters: { status?: string } = {},
) {
  const rows = await flattenByOrg(token, (t, orgId) =>
    listLicenseApplications(t, orgId, filters),
  );
  return byRecent(rows as LicenseApplication[]);
}

export async function listAllLicenses(
  token: string,
  filters: { status?: string } = {},
) {
  const rows = await flattenByOrg(token, (t, orgId) =>
    listLicenses(t, orgId, filters),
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
