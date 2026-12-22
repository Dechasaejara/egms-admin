import "server-only";

import { notFound } from "next/navigation";
import { getFacilityForFeature } from "@/features/facilities/api";
import { getProductionLine } from "@/lib/api/production-lines";
import {
  getProductionRun,
  getProductionRunReconciliation,
} from "@/lib/api/production-runs";
import { getProduct } from "@/lib/api/products";
import type {
  AuthUser,
  Facility,
  Product,
  ProductionLine,
  ProductionRun,
  ProductionRunReconciliation,
} from "@/lib/api/types";
import {
  canReadFacility,
  canReadProductionRun,
  canUpdateProductionRun,
} from "@/lib/auth/permissions";
import { query, queryRecord, type FeatureResult, type QueryResult } from "@/lib/query";
import { normalizeStatus } from "@/features/workflows/workflow";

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
