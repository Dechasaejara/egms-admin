"use client";

import { t, type Locale } from "@/lib/i18n";
import { LIVE_REFRESH_MS } from "@/lib/ui/live-refresh-ms";
import { useLiveRouterRefresh } from "@/lib/ui/use-live-router-refresh";

/** Doc 17 — refresh reconciliation while pulls are pending (TTL + counts). */
export function PrintReconciliationLiveRefresh({
  locale,
  active,
}: {
  locale: Locale;
  active: boolean;
}) {
  useLiveRouterRefresh(LIVE_REFRESH_MS, active);

  if (!active) return null;

  return (
    <p className="text-sm text-muted" role="status">
      {t(locale, "ops.printReconciliationLiveHint")}
    </p>
  );
}
