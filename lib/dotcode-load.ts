import "server-only";
import {
  getStampMark,
  getStampMarkByUid,
  isMissingStampMark,
  listAllUidBatchMarks,
} from "@/lib/api/dotcode";
import { getStampByUid } from "@/lib/api/stamps";
import type { StampMark } from "@/lib/api/types";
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

async function loadByStampId(token: string, stampId: string): Promise<StampMark> {
  try {
    return await getStampMark(token, stampId);
  } catch (error) {
    if (!isMissingStampMark(error)) throw error;
    return getStampMark(token, stampId, { artifact: "svg" });
  }
}

async function loadWithJobFallback(
  token: string,
  jobId: string | undefined,
  uid: string,
  attempt: () => Promise<StampMark>,
): Promise<StampMark> {
  try {
    return await attempt();
  } catch (error) {
    if (jobId && isMissingStampMark(error)) {
      const fromJob = await markFromUidBatch(token, jobId, uid);
      if (fromJob) return fromJob;
    }
    throw error;
  }
}

/** Resolve dot-code mark for preview: bits-only mark first, then SVG, uid route, batch list. */
export async function loadStampMarkForDotCode(
  token: string,
  stampInput: string,
  jobId?: string,
): Promise<StampMark> {
  const stamp = normalizeDotCodeStampInput(stampInput);
  if (!stamp) {
    throw new ApiError(400, "VALIDATION_ERROR", "Enter a stamp id or UID.");
  }

  if (STAMP_ID.test(stamp)) {
    return loadWithJobFallback(token, jobId, stamp, () => loadByStampId(token, stamp));
  }

  return loadWithJobFallback(token, jobId, stamp, async () => {
    try {
      return await getStampMarkByUid(token, stamp);
    } catch (error) {
      if (!isMissingStampMark(error)) throw error;
    }
    const row = await getStampByUid(token, stamp);
    return loadByStampId(token, row.id);
  });
}
