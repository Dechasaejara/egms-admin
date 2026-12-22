import "server-only";
import { listUidBatchMarksPage } from "@/lib/api/dotcode";
import {
  generateUidBatch,
  getUidBatch,
  getUidPolicy,
  retryUidBatch,
} from "@/lib/api/uid";
import {
  generateUidBatchInputSchema,
  listUidBatchMarksQuerySchema,
  uidBatchSchema,
  type GenerateUidBatchInputValue,
  type ListUidBatchMarksQuery,
} from "@/features/uid-batches/schemas";
import type {
  Paginated,
  StampMarkRow,
  UidBatch,
  UidPolicy,
} from "@/lib/api/types";

function logUidBatchParseFailure(scope: string, error: unknown) {
  console.error(`UID batch ${scope} failed schema parse`, error);
}

function keepUidBatch(scope: string, batch: UidBatch): UidBatch {
  const parsed = uidBatchSchema.safeParse(batch);
  if (!parsed.success) {
    logUidBatchParseFailure(scope, parsed.error.flatten());
  }
  return batch;
}

export async function getUidBatchForFeature(
  token: string,
  id: string,
): Promise<UidBatch> {
  const batch = await getUidBatch(token, id);
  return keepUidBatch("detail", batch);
}

export async function getUidPolicyForUidBatchFeature(
  token: string,
  id: string,
): Promise<UidPolicy> {
  return getUidPolicy(token, id);
}

export async function listUidBatchMarksForFeature(
  token: string,
  id: string,
  filters: ListUidBatchMarksQuery | Record<string, unknown> = {},
): Promise<Paginated<StampMarkRow>> {
  const query = listUidBatchMarksQuerySchema.parse(filters);
  return listUidBatchMarksPage(token, id, query.page);
}

export function generateUidBatchForFeature(
  token: string,
  input: GenerateUidBatchInputValue,
  idempotencyKey?: string,
) {
  return generateUidBatch(
    token,
    generateUidBatchInputSchema.parse(input),
    idempotencyKey,
  );
}

export function retryUidBatchForFeature(token: string, id: string) {
  return retryUidBatch(token, id);
}

export {
  generateUidBatch,
  getUidBatch,
  retryUidBatch,
} from "@/lib/api/uid";
