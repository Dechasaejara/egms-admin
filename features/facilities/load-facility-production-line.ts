import "server-only";

import { notFound } from "next/navigation";
import {
  FACILITY_NESTED_LIST_LIMIT,
  getFacilityForFeature,
} from "@/features/facilities/api";
import { getProductionLine } from "@/lib/api/production-lines";
import { listProductionRunsPage } from "@/lib/api/production-runs";
import { listProducts } from "@/lib/api/products";
import type {
  AuthUser,
  Facility,
  Product,
  ProductionLine,
  ProductionRun,
} from "@/lib/api/types";
import {
  canCreateProductionRun,
  canReadFacility,
  canUpdateProductionLine,
} from "@/lib/auth/permissions";
import {
  query,
  queryRecord,
  type FeatureResult,
  type QueryResult,
} from "@/lib/query";
import { normalizeStatus } from "@/features/workflows/workflow";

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
