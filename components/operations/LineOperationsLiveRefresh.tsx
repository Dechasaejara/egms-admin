"use client";

import { t, type Locale } from "@/lib/i18n";
import { LIVE_REFRESH_MS } from "@/lib/ui/live-refresh-ms";
import { useLiveRouterRefresh } from "@/lib/ui/use-live-router-refresh";

/** Doc 17/24 — refresh line console while print pulls are in progress. */
export function LineOperationsLiveRefresh({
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
      {t(locale, "ops.lineOpsLiveRefreshHint")}
    </p>
  );
}
