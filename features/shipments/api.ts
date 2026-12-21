import "server-only";

import { ApiError, apiPage } from "@/lib/api/client";
import {
  allocateShipment,
  createShipment,
  createTraceEntity,
  dispatchShipment,
  getShipment,
  getTraceEntity,
  packTraceEntity,
  queryShipments,
  queryTraceEntities,
  receiveShipment,
  sealTraceEntity,
  unpackTraceEntity,
  type TraceCollectionResult,
} from "@/lib/api/trace";
import type { Paginated, Shipment, TraceEntity } from "@/lib/api/types";
import {
  listShipmentsQuerySchema,
  shipmentSchema,
  traceEntitySchema,
  type ListShipmentsQuery,
} from "@/features/shipments/schemas";

export type ShipmentsFeatureList<T> = Paginated<T> & {
  listUnavailable?: boolean;
};

function logShipmentsParseFailure(scope: string, error: unknown) {
  console.error(`Shipments ${scope} failed schema parse`, error);
}

function keepEntity(scope: string, row: TraceEntity): TraceEntity {
  const parsed = traceEntitySchema.safeParse(row);
  if (!parsed.success) {
    logShipmentsParseFailure(scope, parsed.error.flatten());
  }
  return row;
}

function keepShipment(scope: string, row: Shipment): Shipment {
  const parsed = shipmentSchema.safeParse(row);
  if (!parsed.success) {
    logShipmentsParseFailure(scope, parsed.error.flatten());
  }
  return row;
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

function emptyUnavailable<T>(pageSize: number): ShipmentsFeatureList<T> {
  return {
    data: [],
    pageInfo: {
      currentPage: 1,
      pageSize,
      totalPages: 0,
      totalItems: 0,
      hasNextPage: false,
      hasPreviousPage: false,
    },
    listUnavailable: true,
  };
}

async function listTraceCollectionPage<T>(
  token: string,
  organizationId: string,
  segment: "entities" | "shipments",
  query: ListShipmentsQuery,
  fallback: (
    token: string,
    organizationId: string,
  ) => Promise<TraceCollectionResult<T>>,
): Promise<ShipmentsFeatureList<T>> {
  const path = `/organizations/${organizationId}/trace/${segment}`;
  try {
    const page = await apiPage<T>(path, {
      token,
      query: { page: query.page, limit: query.limit },
    });
    if (
      page.pageInfo.totalItems === page.data.length &&
      page.data.length > query.limit
    ) {
      return paginateRows(page.data, query.page, query.limit);
    }
    return page;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 405)) {
      const collected = await fallback(token, organizationId);
      if (collected.listUnavailable) {
        return emptyUnavailable(query.limit);
      }
      return paginateRows(collected.items, query.page, query.limit);
    }
    throw error;
  }
}

/**
 * Gateway list: GET `/organizations/{organizationId}/trace/entities`
 * with `page` + `limit`. Missing collection GET keeps the live
 * `listUnavailable` empty state from `lib/api/trace.ts`.
 */
export async function listTraceEntitiesForFeature(
  token: string,
  organizationId: string,
  filters: ListShipmentsQuery | Record<string, unknown> = {},
): Promise<ShipmentsFeatureList<TraceEntity>> {
  const query = listShipmentsQuerySchema.parse(filters);
  const page = await listTraceCollectionPage(
    token,
    organizationId,
    "entities",
    query,
    queryTraceEntities,
  );
  return {
    ...page,
    data: page.data.map((row) => keepEntity("entity list row", row)),
  };
}

/**
 * Gateway list: GET `/organizations/{organizationId}/trace/shipments`
 * with `page` + `limit`.
 */
export async function listShipmentsForFeature(
  token: string,
  organizationId: string,
  filters: ListShipmentsQuery | Record<string, unknown> = {},
): Promise<ShipmentsFeatureList<Shipment>> {
  const query = listShipmentsQuerySchema.parse(filters);
  const page = await listTraceCollectionPage(
    token,
    organizationId,
    "shipments",
    query,
    queryShipments,
  );
  return {
    ...page,
    data: page.data.map((row) => keepShipment("shipment list row", row)),
  };
}

export async function getTraceEntityForFeature(
  token: string,
  organizationId: string,
  id: string,
): Promise<TraceEntity> {
  const row = await getTraceEntity(token, organizationId, id);
  return keepEntity("entity detail", row);
}

export async function getShipmentForFeature(
  token: string,
  organizationId: string,
  id: string,
): Promise<Shipment> {
  const row = await getShipment(token, organizationId, id);
  return keepShipment("shipment detail", row);
}

export {
  allocateShipment,
  createShipment,
  createTraceEntity,
  dispatchShipment,
  getShipment,
  getTraceEntity,
  packTraceEntity,
  queryShipments,
  queryTraceEntities,
  receiveShipment,
  sealTraceEntity,
  unpackTraceEntity,
};
