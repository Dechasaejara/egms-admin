import "server-only";
import { apiListAll, apiRequest } from "@/lib/api/client";
import type { ProductionLineBoardRow } from "@/lib/api/types";

export function listProductionLineOperations(token: string, organizationId: string) {
  return apiListAll<ProductionLineBoardRow>(
    `/organizations/${organizationId}/production-line-operations`,
    { token },
  );
}

export function getProductionLineOperations(token: string, productionLineId: string) {
  return apiRequest<ProductionLineBoardRow>(
    `/production-lines/${productionLineId}/operations`,
    { token },
  );
}

export function postProductionLineEvent(
  token: string,
  productionLineId: string,
  input: {
    eventType: string;
    externalEventId: string;
    localSequence: string;
    eventTime: string;
    faultMessage?: string;
    productionRunId?: string;
    stampUid?: string;
  },
) {
  return apiRequest<unknown>(
    `/production-lines/${productionLineId}/operations/events`,
    { method: "POST", token, body: input },
  );
}

export function startProductionLine(
  token: string,
  productionLineId: string,
  input: {
    productId: string;
    productVariantId: string;
    stampBatchId: string;
    productPackagingId?: string;
    reason: string;
  },
) {
  return apiRequest<unknown>(
    `/production-lines/${productionLineId}/operations/start`,
    { method: "POST", token, body: input },
  );
}

export function switchProductionLine(
  token: string,
  productionLineId: string,
  input: {
    productId: string;
    productVariantId: string;
    stampBatchId: string;
    mode: string;
    afterCount?: string;
    reason: string;
  },
) {
  return apiRequest<unknown>(
    `/production-lines/${productionLineId}/operations/switch`,
    { method: "POST", token, body: input },
  );
}

export function cancelProductionLineSwitch(
  token: string,
  productionLineId: string,
  reason: string,
) {
  return apiRequest<unknown>(
    `/production-lines/${productionLineId}/operations/switch/cancel`,
    { method: "POST", token, body: { reason } },
  );
}
