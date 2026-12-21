import {
  stampBatchGenerationPolling,
  type StampBatchGenerationProgress,
} from "@/lib/uid-batch";
import { DetailPanel } from "@/components/ui/DetailLayout";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatQty } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { StampGenerationPoller } from "@/features/stamps/components/StampGenerationPoller";
import type { IssuableStampBatch } from "@/lib/platform-lists";

export function StampBatchGenerationPanel({
  locale,
  batch,
  progress,
}: {
  locale: Locale;
  batch: IssuableStampBatch;
  progress: StampBatchGenerationProgress;
}) {
  const jobs = progress.jobs ?? [];
  if (!jobs.length && progress.issuedQuantity == null) return null;

  const polling = stampBatchGenerationPolling(progress, batch);

  return (
    <DetailPanel
      title={t(locale, "stamps.generationProgressTitle")}
      description={t(locale, "stamps.generationProgressBody")}
    >
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span>
          {t(locale, "stamps.issuedOfRequested", {
            issued: formatQty(progress.issuedQuantity ?? batch.issuedQuantity ?? 0, locale),
            total: formatQty(progress.quantity ?? batch.quantity ?? 0, locale),
          })}
        </span>
        {progress.status ? (
          <StatusBadge status={progress.status} locale={locale} />
        ) : batch.status ? (
          <StatusBadge status={batch.status} locale={locale} />
        ) : null}
      </div>
      <StampGenerationPoller locale={locale} active={polling} />
      <ul className="mt-4 space-y-3">
        {jobs.map((job) => (
          <li
            key={job.id}
            className="rounded-lg border border-hairline p-3 text-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-ink">{job.id.slice(0, 8)}…</span>
              {job.status ? <StatusBadge status={job.status} locale={locale} /> : null}
            </div>
            <dl className="mt-2 grid gap-1 text-ink-soft sm:grid-cols-3">
              {job.chunksTotal != null ? (
                <div>
                  <dt className="text-xs uppercase tracking-wide">{t(locale, "stamps.chunksTotal")}</dt>
                  <dd>{formatQty(job.chunksTotal, locale)}</dd>
                </div>
              ) : null}
              {job.chunksCompleted != null ? (
                <div>
                  <dt className="text-xs uppercase tracking-wide">
                    {t(locale, "stamps.chunksCompleted")}
                  </dt>
                  <dd>{formatQty(job.chunksCompleted, locale)}</dd>
                </div>
              ) : null}
              {job.chunksFailed != null && job.chunksFailed > 0 ? (
                <div>
                  <dt className="text-xs uppercase tracking-wide text-bad">
                    {t(locale, "stamps.chunksFailed")}
                  </dt>
                  <dd className="text-bad">{formatQty(job.chunksFailed, locale)}</dd>
                </div>
              ) : null}
            </dl>
            {job.chunksByStatus?.length ? (
              <ul className="mt-2 flex flex-wrap gap-2">
                {job.chunksByStatus.map((row) => (
                  <li
                    key={`${job.id}-${row.status}`}
                    className="rounded bg-surface-raised px-2 py-0.5 text-xs"
                  >
                    <StatusBadge status={row.status} locale={locale} />
                    <span className="ml-1 font-mono">{row.count}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
    </DetailPanel>
  );
}