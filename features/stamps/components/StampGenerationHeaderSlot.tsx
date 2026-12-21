import { StampGenerationChunkProgress } from "@/features/stamps/components/StampGenerationChunkProgress";
import {
  buildChunkProgressView,
  fetchActiveStampBatchGeneration,
  generationProgressVisible,
} from "@/lib/stamp-chunk-progress";
import type { IssuableStampBatch } from "@/lib/platform-lists";
import { query } from "@/lib/query";
import type { Locale } from "@/lib/i18n";

export async function StampGenerationHeaderSlot({
  locale,
  batches,
  approved,
  preferredBatchId,
}: {
  locale: Locale;
  batches: IssuableStampBatch[];
  approved: boolean;
  preferredBatchId?: string;
}) {
  if (!approved || !batches.length) return null;

  const loaded = await query((token) =>
    fetchActiveStampBatchGeneration(token, batches, preferredBatchId),
  );
  if (!loaded.ok || !loaded.data) return null;

  const { batch, progress, polling } = loaded.data;
  if (!generationProgressVisible(progress, batch)) return null;

  const view = buildChunkProgressView(progress);
  if (!view) return null;

  return (
    <StampGenerationChunkProgress
      locale={locale}
      active={polling}
      totalChunks={view.totalChunks}
      completedPercent={view.completedPercent}
      inFlightCount={view.inFlightCount}
      summary={view.summary}
      segments={view.segments}
    />
  );
}