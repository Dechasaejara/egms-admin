import "server-only";
import {
  getStampMark,
  isMissingStampMark,
  listAllUidBatchMarks,
} from "@/lib/api/dotcode";
import { getStamp, getStampByUid } from "@/lib/api/stamps";
import type { Stamp, StampMark } from "@/lib/api/types";
import { ApiError } from "@/lib/api/client";

const STAMP_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function normalizeDotCodeStampInput(value: string) {
  return value.trim().replace(/\/+$/, "");
}

function rowToStampMark(row: {
  uid?: string | null;
  qrPayload?: string | null;
  dotBitsBase64?: string | null;
  pitchMm?: number;
}): StampMark | null {
  const bits = row.dotBitsBase64?.trim() ?? "";
  const payload = row.qrPayload?.trim() ?? "";
  if (!bits && !payload) return null;
  return {
    uid: row.uid ?? undefined,
    qrPayload: row.qrPayload,
    dotBitsBase64: row.dotBitsBase64,
    pitchMm: row.pitchMm,
  };
}

async function markFromUidBatch(
  token: string,
  jobId: string,
  uid: string,
): Promise<StampMark | null> {
  const rows = await listAllUidBatchMarks(token, jobId);
  const row = rows.find((entry) => entry.uid?.trim() === uid);
  if (!row) return null;
  return rowToStampMark(row);
}

/** UUID mark fetch — svg artifact first (pre-a00ec18 working admin default). */ // pragma: allowlist secret
async function loadByStampId(token: string, stampId: string): Promise<StampMark> {
  try {
    return await getStampMark(token, stampId, { artifact: "svg" });
  } catch (error) {
    if (!isMissingStampMark(error)) throw error;
  }
  return getStampMark(token, stampId);
}

async function resolveStamp(token: string, stampInput: string): Promise<Stamp> {
  if (STAMP_ID.test(stampInput)) {
    return getStamp(token, stampInput);
  }
  return getStampByUid(token, stampInput);
}

/**
 * Resolve mark for preview / designer.
 *
 * Confirmed live path for human UID:
 *   GET /stamps/uid/{uid} → 200
 *   GET /stamps/{uuid}/mark → 404 with gateway body when unsigned
 *
 * Never call GET /stamps/{humanUid}/mark (Prisma P2023).
 * Prefer the gateway's own error message over a synthesized admin hint. // pragma: allowlist secret
 */
export async function loadStampMarkForDotCode(
  token: string,
  stampInput: string,
  jobId?: string,
): Promise<StampMark> {
  const stampKey = normalizeDotCodeStampInput(stampInput);
  if (!stampKey) {
    throw new ApiError(400, "VALIDATION_ERROR", "Enter a stamp id or UID.");
  }

  let stamp: Stamp;
  try {
    stamp = await resolveStamp(token, stampKey);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      throw new ApiError(
        404,
        error.code || "NOT_FOUND",
        error.message || `No stamp found for ${stampKey}.`,
      );
    }
    throw error;
  }

  if (!stamp.id || !STAMP_ID.test(stamp.id)) {
    throw new ApiError(
      500,
      "INVALID_STAMP_ID",
      `Stamp ${stampKey} resolved without a UUID id.`,
    );
  }

  let markMissing: ApiError | undefined;
  try {
    return await loadByStampId(token, stamp.id);
  } catch (error) {
    if (!isMissingStampMark(error)) throw error;
    markMissing = error instanceof ApiError ? error : undefined;
  }

  // Only scan marks when the operator supplied a Job id (bounded list UI).
  // Do not walk generationBatchId automatically — issued batches can be millions of rows.
  const explicitJob = jobId?.trim();
  if (explicitJob) {
    try {
      const fromJob = await markFromUidBatch(
        token,
        explicitJob,
        stamp.uid?.trim() || stampKey,
      );
      if (fromJob) return fromJob;
    } catch {
      // Job missing or marks unavailable — keep the mark 404 below.
    }
  }

  if (markMissing) throw markMissing;
  throw new ApiError(404, "STAMP_MARK_NOT_FOUND", "Stamp mark not found");
}
