import Link from "next/link";
import type { StampOrder, StampOrderAutoGeneration } from "@/lib/api/types";
import { ButtonLink } from "@/components/ui/Button";
import { DetailPanel } from "@/components/ui/DetailLayout";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { t, type Locale } from "@/lib/i18n";
import { stampBatchesListPath, stampJobPath } from "@/lib/stamp-nav";

export function StampOrderAutoGenerationPanel({
  locale,
  order,
}: {
  locale: Locale;
  order: StampOrder;
}) {
  const auto: StampOrderAutoGeneration | undefined = order.autoGeneration;
  if (!auto?.status || auto.status === "DISABLED") return null;

  const batches = auto.batches ?? [];
  const partial = auto.status === "PARTIAL";

  return (
    <DetailPanel
      title={t(locale, "stamps.autoGenerationTitle")}
      description={t(locale, "stamps.autoGenerationBody")}
    >
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge
          status={partial ? "PARTIAL" : auto.status}
          locale={locale}
        />
        {auto.message ? (
          <p className="text-sm text-ink-soft">{auto.message}</p>
        ) : null}
      </div>
      {partial ? (
        <p className="mt-2 text-sm text-ink-soft">{t(locale, "stamps.autoGenerationPartial")}</p>
      ) : null}
      {batches.length > 0 ? (
        <ul className="mt-3 space-y-2 text-sm">
          {batches.map((row) => (
              <li
                key={row.stampBatchId}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2 last:border-0"
              >
                <span className="font-mono">{row.stampBatchId.slice(0, 8)}</span>
                <StatusBadge status={row.status ?? "UNKNOWN"} locale={locale} />
                {row.message ? (
                  <span className="text-xs text-ink-soft">{row.message}</span>
                ) : null}
                <Link
                  href={`/stamps/batches/${row.stampBatchId}`}
                  className="ui-link text-xs"
                >
                  {t(locale, "uid.batchesTitle")}
                </Link>
                {row.jobId ? (
                  <Link href={stampJobPath(row.jobId)} className="ui-link text-xs font-mono">
                    {t(locale, "stamps.autoGenerationJobLink")}
                  </Link>
                ) : null}
              </li>
          ))}
        </ul>
      ) : null}
      {partial ? (
        <ButtonLink href={stampBatchesListPath()} variant="ghost" className="mt-3">
          {t(locale, "stamps.autoGenerationManual")}
        </ButtonLink>
      ) : null}
    </DetailPanel>
  );
}