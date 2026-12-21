"use client";

import Link from "next/link";
import { isPrintPoolLockedStampStatus } from "@/lib/factory-print-path";
import { t, type Locale } from "@/lib/i18n";

export function StampPulledNotice({
  locale,
  status,
  batchHref,
  productionLineId,
}: {
  locale: Locale;
  status?: string | null;
  batchHref?: string;
  productionLineId?: string | null;
}) {
  if (!isPrintPoolLockedStampStatus(status)) return null;

  return (
    <div
      className="mb-4 max-w-3xl rounded-[var(--radius-card)] border border-hairline bg-warning-soft px-4 py-3 text-sm leading-relaxed text-ink"
      role="status"
    >
      <p>{t(locale, "inventory.pulledHint")}</p>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        {batchHref ? (
          <Link href={batchHref} className="ui-link">
            {t(locale, "inventory.pulledOpenBatch")}
          </Link>
        ) : null}
        {productionLineId ? (
          <Link href={`/operations/${productionLineId}`} className="ui-link">
            {t(locale, "inventory.pulledOpenLineOps")}
          </Link>
        ) : null}
        <Link href="/devices" className="ui-link">
          {t(locale, "nav.factoryMonitor")}
        </Link>
      </p>
    </div>
  );
}
