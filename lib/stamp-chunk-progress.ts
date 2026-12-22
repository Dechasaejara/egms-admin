import { getStampBatchGeneration } from "@/lib/api/stamps";
import type { BadgeTone } from "@/lib/status";
import { statusTone } from "@/lib/status";
import type { IssuableStampBatch } from "@/lib/platform-lists";
import {
  stampBatchGenerationPolling,
  stampBatchMegaJobActive,
  type StampBatchGenerationProgress,
} from "@/lib/uid-batch";
import { normalizeStatus, remainingIssueQty } from "@/features/workflows/workflow";

/** Chunk lifecycle order for stacked progress (wave 5 stamp generation). */
export const CHUNK_STATUS_ORDER = [
  "PLANNED",
  "QUEUED",
  "RESERVED",
  "GENERATED",
  "FAILED",
  "CANCELLED",
] as const;

export type ChunkProgressSegment = {
  status: string;
  count: number;
  percent: number;
  tone: BadgeTone;
};

export type ChunkProgressSummary = {
  generated: number;
  planned: number;
  queued: number;
  reserved: number;
  failed: number;
  cancelled: number;
};

export type ChunkProgressView = {
  totalChunks: number;
  segments: ChunkProgressSegment[];
  completedPercent: number;
  summary: ChunkProgressSummary;
  inFlightCount: number;
};

function mergeChunksByStatus(progress: StampBatchGenerationProgress): Map<string, number> {
  const merged = new Map<string, number>();
  for (const job of progress.jobs ?? []) {
    for (const row of job.chunksByStatus ?? []) {
      const key = row.status.toUpperCase();
      merged.set(key, (merged.get(key) ?? 0) + row.count);
    }
  }
  return merged;
}

function resolveTotalChunks(
  merged: Map<string, number>,
  progress: StampBatchGenerationProgress,
): number {
  const fromStatuses = [...merged.values()].reduce((sum, count) => sum + count, 0);
  if (fromStatuses > 0) return fromStatuses;
  const fromJobs = (progress.jobs ?? [])
    .map((job) => job.chunksTotal)
    .filter((value): value is number => value != null && value > 0);
  if (fromJobs.length) return Math.max(...fromJobs);
  return 0;
}

export function buildChunkProgressView(
  progress: StampBatchGenerationProgress | null | undefined,
): ChunkProgressView | null {
  if (!progress) return null;
  const merged = mergeChunksByStatus(progress);
  const totalChunks = resolveTotalChunks(merged, progress);
  if (totalChunks <= 0) return null;

  const generatedCount = merged.get("GENERATED") ?? 0;
  const remaining = new Map(merged);
  const segments: ChunkProgressSegment[] = [];

  for (const status of CHUNK_STATUS_ORDER) {
    const count = remaining.get(status) ?? 0;
    if (count <= 0) continue;
    segments.push({
      status,
      count,
      percent: (count / totalChunks) * 100,
      tone: statusTone(status),
    });
    remaining.delete(status);
  }

  for (const [status, count] of remaining) {
    if (count <= 0) continue;
    segments.push({
      status,
      count,
      percent: (count / totalChunks) * 100,
      tone: statusTone(status),
    });
  }

  const completedPercent = (generatedCount / totalChunks) * 100;

  const summary: ChunkProgressSummary = {
    generated: generatedCount,
    planned: merged.get("PLANNED") ?? 0,
    queued: merged.get("QUEUED") ?? 0,
    reserved: merged.get("RESERVED") ?? 0,
    failed: merged.get("FAILED") ?? 0,
    cancelled: merged.get("CANCELLED") ?? 0,
  };
  const inFlightCount = summary.planned + summary.queued + summary.reserved;

  return { totalChunks, segments, completedPercent, summary, inFlightCount };
}

export function generationProgressVisible(
  progress: StampBatchGenerationProgress | null | undefined,
  batch: Pick<IssuableStampBatch, "quantity" | "issuedQuantity" | "status">,
) {
  if (!buildChunkProgressView(progress)) return false;
  if (stampBatchMegaJobActive(progress)) return true;
  if (stampBatchGenerationPolling(progress, batch)) return true;
  const view = buildChunkProgressView(progress);
  if (!view) return false;
  const hasOpen = view.segments.some((row) =>
    ["PLANNED", "QUEUED", "RESERVED"].includes(row.status),
  );
  return hasOpen || view.completedPercent < 100;
}

function batchEligibleForGeneration(batch: IssuableStampBatch) {
  return (
    remainingIssueQty(batch) > 0 ||
    Boolean(batch.uidGenerationBatchId) ||
    normalizeStatus(batch.status) !== "ISSUED"
  );
}

export async function fetchActiveStampBatchGeneration(
  token: string,
  batches: IssuableStampBatch[],
  preferredBatchId?: string,
): Promise<{
  batch: IssuableStampBatch;
  progress: StampBatchGenerationProgress;
  polling: boolean;
} | null> {
  const tryBatch = async (batch: IssuableStampBatch) => {
    let progress: StampBatchGenerationProgress | null;
    try {
      progress = await getStampBatchGeneration(token, batch.id);
    } catch {
      return null;
    }
    if (!progress) return null;
    const view = buildChunkProgressView(progress);
    if (!view) return null;
    return {
      batch,
      progress,
      polling: stampBatchGenerationPolling(progress, batch),
    };
  };

  if (preferredBatchId) {
    const preferred = batches.find((batch) => batch.id === preferredBatchId);
    if (preferred) {
      const loaded = await tryBatch(preferred);
      if (loaded) return loaded;
    }
  }

  const eligible = batches.filter(batchEligibleForGeneration);
  const loaded = await Promise.all(eligible.map((batch) => tryBatch(batch)));

  const active = loaded.find(
    (row) => row && (row.polling || stampBatchMegaJobActive(row.progress)),
  );
  if (active) return active;

  return loaded.find(Boolean) ?? null;
}