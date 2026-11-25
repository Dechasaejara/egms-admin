import type {
  ReferenceItem,
  StampBatch,
  StampOrder,
  StampOrderItem,
  UidBatch,
} from "@/lib/api/types";
import { findStampOrderLineForBatch } from "@/lib/stamp-order";
import { coerceQty } from "@/lib/format";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string) {
  return UUID_RE.test(value);
}

function readString(record: Record<string, unknown>, key: string) {
  const value = record[key];
  return typeof value === "string" && value.length ? value : undefined;
}

function readReferenceItem(value: unknown): ReferenceItem | undefined {
  if (!value || typeof value !== "object") return undefined;
  const record = value as Record<string, unknown>;
  const id = readString(record, "id");
  const code = readString(record, "code");
  const nameEn = readString(record, "nameEn") ?? readString(record, "name");
  if (!id && !code && !nameEn) return undefined;
  return {
    id: id ?? "",
    code: code ?? "",
    nameEn: nameEn ?? "",
    nameAm: readString(record, "nameAm"),
    descriptionEn: readString(record, "descriptionEn"),
    descriptionAm: readString(record, "descriptionAm"),
    status: readString(record, "status"),
  };
}

export function resolveStampBatchId(
  batch: Partial<StampBatch> & Record<string, unknown>,
): string | undefined {
  const record = batch as Record<string, unknown>;
  const orderItem =
    record.orderItem && typeof record.orderItem === "object"
      ? (record.orderItem as Record<string, unknown>)
      : undefined;
  const orderId =
    readString(record, "stampOrderId") ??
    readString(record, "orderId") ??
    readString(orderItem ?? {}, "orderId");

  for (const key of ["stampBatchId", "batchId", "id"] as const) {
    const candidate = readString(record, key);
    if (!candidate || !isUuid(candidate)) continue;
    if (orderId && candidate === orderId) continue;
    return candidate;
  }
  return undefined;
}

export function normalizeStampBatch(raw: unknown): StampBatch | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  const id = resolveStampBatchId(record as StampBatch & Record<string, unknown>);
  if (!id) return null;

  const orderItem =
    record.orderItem && typeof record.orderItem === "object"
      ? (record.orderItem as Record<string, unknown>)
      : undefined;
  const uidGenerationBatches = Array.isArray(record.uidGenerationBatches)
    ? record.uidGenerationBatches
    : [];
  const firstUidJob =
    uidGenerationBatches[0] && typeof uidGenerationBatches[0] === "object"
      ? (uidGenerationBatches[0] as Record<string, unknown>)
      : undefined;

  return {
    id,
    batchNumber: readString(record, "batchNumber"),
    status: readString(record, "status"),
    quantity: coerceQty(record.quantity),
    issuedQuantity: coerceQty(record.issuedQuantity),
    stampOrderId:
      readString(record, "stampOrderId") ??
      readString(record, "orderId") ??
      readString(orderItem ?? {}, "orderId"),
    stampOrderItemId:
      readString(record, "stampOrderItemId") ??
      readString(record, "orderItemId") ??
      readString(orderItem ?? {}, "id"),
    productId:
      readString(record, "productId") ?? readString(orderItem ?? {}, "productId"),
    markingTypeId:
      readString(record, "markingTypeId") ??
      readString(orderItem ?? {}, "markingTypeId"),
    uidGenerationBatchId:
      readString(record, "uidGenerationBatchId") ??
      readString(firstUidJob ?? {}, "id"),
    serializationRuleId:
      readString(record, "serializationRuleId") ??
      readString(firstUidJob ?? {}, "serializationRuleId"),
    createdAt: readString(record, "createdAt"),
    expiresAt: readString(record, "expiresAt") ?? readString(record, "issuedAt"),
  };
}

export function stampOrderItemFromBatchPayload(raw: unknown): StampOrderItem | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const record = raw as Record<string, unknown>;
  const orderItem =
    record.orderItem && typeof record.orderItem === "object"
      ? (record.orderItem as Record<string, unknown>)
      : undefined;
  if (!orderItem) return undefined;

  const productId = readString(orderItem, "productId");
  const markingTypeId = readString(orderItem, "markingTypeId");
  const id = readString(orderItem, "id");
  if (!productId || !markingTypeId) return undefined;

  const markingType =
    readReferenceItem(orderItem.markingType) ?? readReferenceItem(record.markingType);
  const productNode =
    orderItem.product && typeof orderItem.product === "object"
      ? (orderItem.product as Record<string, unknown>)
      : record.product && typeof record.product === "object"
        ? (record.product as Record<string, unknown>)
        : undefined;
  const product =
    productNode && (readString(productNode, "id") || readString(productNode, "nameEn"))
      ? {
          id: readString(productNode, "id") ?? productId,
          organizationId: readString(productNode, "organizationId") ?? "",
          goodsCategoryId: readString(productNode, "goodsCategoryId") ?? "",
          nameEn: readString(productNode, "nameEn") ?? readString(productNode, "name") ?? "",
          nameAm: readString(productNode, "nameAm"),
          primaryUnitId: readString(productNode, "primaryUnitId") ?? "",
        }
      : undefined;

  return {
    id,
    productId,
    markingTypeId,
    requestedQty:
      coerceQty(orderItem.requestedQty) ??
      coerceQty(orderItem.approvedQty) ??
      0,
    product,
    markingType,
  };
}

export type UidGenerationJobRef = {
  id: string;
  quantity?: number;
  status?: string;
  generatedAt?: string;
  serializationRuleId?: string;
};

export function uidJobsFromBatchPayload(raw: unknown): UidGenerationJobRef[] {
  if (!raw || typeof raw !== "object") return [];
  const record = raw as Record<string, unknown>;
  const jobs = Array.isArray(record.uidGenerationBatches) ? record.uidGenerationBatches : [];
  const result: UidGenerationJobRef[] = [];
  for (const entry of jobs) {
    if (!entry || typeof entry !== "object") continue;
    const job = entry as Record<string, unknown>;
    const id = readString(job, "id");
    if (!id) continue;
    result.push({
      id,
      quantity: coerceQty(job.quantity),
      status: readString(job, "status"),
      generatedAt: readString(job, "generatedAt"),
      serializationRuleId: readString(job, "serializationRuleId"),
    });
  }
  return result;
}

export type StampBatchMatchingContext = StampBatch & {
  organizationId?: string;
  stampOrderId?: string;
  orderNumber?: string;
  productNameEn?: string;
  productNameAm?: string;
  markingNameEn?: string;
  markingNameAm?: string;
};

export function enrichIssuableStampBatchFromListPayload(
  batch: StampBatch,
  organizationId: string,
  raw: unknown = batch,
): StampBatchMatchingContext {
  if (!raw || typeof raw !== "object") {
    return { ...batch, organizationId };
  }
  const record = raw as Record<string, unknown>;
  const line = stampOrderItemFromBatchPayload(raw);
  const stampOrder =
    record.stampOrder && typeof record.stampOrder === "object"
      ? (record.stampOrder as Record<string, unknown>)
      : undefined;
  const orderNumber =
    readString(record, "orderNumber") ?? readString(stampOrder ?? {}, "orderNumber");
  const orderId =
    batch.stampOrderId ??
    readString(stampOrder ?? {}, "id") ??
    readString(record, "stampOrderId");

  if (line || orderNumber || orderId) {
    return enrichStampBatchForMatching(
      batch,
      {
        id: orderId ?? "",
        organizationId,
        orderNumber,
        items: line ? [line] : undefined,
      },
      line,
    );
  }
  return { ...batch, organizationId };
}

export function stampBatchListRowNeedsOrderFetch(row: StampBatchMatchingContext): boolean {
  if (!row.stampOrderId) return false;
  if (!row.orderNumber) return true;
  if (row.productId && !row.productNameEn && !row.productNameAm) return true;
  if (row.markingTypeId && !row.markingNameEn && !row.markingNameAm) return true;
  return false;
}

export function enrichStampBatchForMatching(
  batch: StampBatch,
  order?: Pick<StampOrder, "id" | "organizationId" | "orderNumber" | "items">,
  line?: StampOrderItem,
): StampBatchMatchingContext {
  const resolvedLine = line ?? (order ? findStampOrderLineForBatch(order, batch) : undefined);
  return {
    ...batch,
    organizationId: order?.organizationId,
    productId: batch.productId ?? resolvedLine?.productId,
    markingTypeId: batch.markingTypeId ?? resolvedLine?.markingTypeId,
    stampOrderItemId: batch.stampOrderItemId ?? resolvedLine?.id,
    stampOrderId: batch.stampOrderId ?? order?.id,
    orderNumber: order?.orderNumber,
    productNameEn: resolvedLine?.product?.nameEn,
    productNameAm: resolvedLine?.product?.nameAm,
    markingNameEn: resolvedLine?.markingType?.nameEn,
    markingNameAm: resolvedLine?.markingType?.nameAm,
  };
}

export function batchesFromStampOrder(order: StampOrder): StampBatch[] {
  const seen = new Set<string>();
  const batches: StampBatch[] = [];

  function add(raw: unknown, item?: StampOrderItem) {
    const batch = normalizeStampBatch(raw);
    if (!batch || seen.has(batch.id)) return;
    seen.add(batch.id);
    batches.push({
      ...batch,
      productId: batch.productId ?? item?.productId,
      markingTypeId: batch.markingTypeId ?? item?.markingTypeId,
      stampOrderItemId: batch.stampOrderItemId ?? item?.id,
    });
  }

  for (const batch of order.batches ?? []) add(batch);
  for (const item of order.items ?? []) {
    for (const batch of item.batches ?? []) add(batch, item);
  }
  return batches;
}

export function resolveUidBatchId(raw: unknown): string | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const record = raw as Record<string, unknown>;
  for (const candidate of [
    record.id,
    record.uidGenerationBatchId,
    record.generationBatchId,
  ]) {
    if (typeof candidate === "string" && isUuid(candidate)) return candidate;
  }
  if (record.batch && typeof record.batch === "object") {
    return resolveUidBatchId(record.batch);
  }
  if (record.data && typeof record.data === "object") {
    return resolveUidBatchId(record.data);
  }
  return undefined;
}

export type StampBatchIssueState = {
  issued: number;
  jobs: number;
};

export function stampBatchIssueAdvanced(
  before: StampBatchIssueState | null,
  after: StampBatchIssueState | null,
) {
  if (!before || !after) return false;
  return after.issued > before.issued || after.jobs > before.jobs;
}

export type StampBatchChunkStatusCount = {
  status: string;
  count: number;
};

export type StampBatchGenerationJob = {
  id: string;
  status?: string;
  chunksTotal?: number;
  chunksCompleted?: number;
  chunksFailed?: number;
  chunksByStatus?: StampBatchChunkStatusCount[];
};

export type StampBatchGenerationProgress = {
  id: string;
  status?: string;
  quantity?: number;
  issuedQuantity?: number;
  jobs?: StampBatchGenerationJob[];
};

const GENERATION_JOB_TERMINAL = new Set(["COMPLETED", "FAILED", "CANCELLED"]);
const UID_JOB_ACTIVE = new Set(["QUEUED", "RESERVED", "PLANNED"]);

export function normalizeStampBatchGeneration(raw: unknown): StampBatchGenerationProgress | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  const id = readString(record, "id");
  if (!id) return null;

  const jobsRaw = Array.isArray(record.jobs) ? record.jobs : [];
  const jobs: StampBatchGenerationJob[] = [];
  for (const entry of jobsRaw) {
    if (!entry || typeof entry !== "object") continue;
    const job = entry as Record<string, unknown>;
    const jobId = readString(job, "id");
    if (!jobId) continue;
    const chunksRaw = Array.isArray(job.chunksByStatus) ? job.chunksByStatus : [];
    const chunksByStatus: StampBatchChunkStatusCount[] = [];
    for (const chunk of chunksRaw) {
      if (!chunk || typeof chunk !== "object") continue;
      const row = chunk as Record<string, unknown>;
      const status = readString(row, "status");
      const count = coerceQty(row.count);
      if (!status || count == null) continue;
      chunksByStatus.push({ status, count });
    }
    jobs.push({
      id: jobId,
      status: readString(job, "status"),
      chunksTotal: coerceQty(job.chunksTotal),
      chunksCompleted: coerceQty(job.chunksCompleted),
      chunksFailed: coerceQty(job.chunksFailed),
      chunksByStatus: chunksByStatus.length ? chunksByStatus : undefined,
    });
  }

  return {
    id,
    status: readString(record, "status"),
    quantity: coerceQty(record.quantity),
    issuedQuantity: coerceQty(record.issuedQuantity),
    jobs: jobs.length ? jobs : undefined,
  };
}

export function stampBatchMegaJobActive(progress: StampBatchGenerationProgress | null | undefined) {
  if (!progress?.jobs?.length) return false;
  return progress.jobs.some((job) => {
    const status = (job.status ?? "").toUpperCase();
    return status && !GENERATION_JOB_TERMINAL.has(status);
  });
}

export function uidBatchSigningActive(status?: string | null) {
  const normalized = (status ?? "").toUpperCase();
  return UID_JOB_ACTIVE.has(normalized);
}

export function stampBatchGenerationPolling(
  progress: StampBatchGenerationProgress | null | undefined,
  batch: Pick<StampBatch, "quantity" | "issuedQuantity" | "status">,
) {
  if (stampBatchMegaJobActive(progress)) return true;
  const qty = batch.quantity ?? 0;
  const issued = batch.issuedQuantity ?? 0;
  if (qty > 0 && issued < qty && (progress?.jobs?.length ?? 0) > 0) return true;
  return false;
}

export function normalizeUidBatch(raw: unknown): UidBatch {
  const base = (
    raw && typeof raw === "object" ? raw : {}
  ) as Record<string, unknown>;
  const id = resolveUidBatchId(raw);
  const failureReason = base.failureReason;
  return {
    id: id ?? "",
    status: readString(base, "status"),
    stampBatchId: readString(base, "stampBatchId") ?? readString(base, "batchId"),
    serializationRuleId: readString(base, "serializationRuleId"),
    quantity: coerceQty(base.quantity) ?? coerceQty(base.generatedCount),
    generatedCount: coerceQty(base.generatedCount),
    marksReady: coerceQty(base.marksReady),
    failureReason:
      typeof failureReason === "string" || failureReason === null ? failureReason : undefined,
    queued: typeof base.queued === "boolean" ? base.queued : undefined,
    createdAt: readString(base, "createdAt"),
  };
}
