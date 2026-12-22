"use client";

import { t, type Locale } from "@/lib/i18n";
import { DEVICE_MONITOR_LIVE_REFRESH_MS } from "@/lib/ui/live-refresh-ms";
import { useLiveRouterRefresh } from "@/lib/ui/use-live-router-refresh";

/** Doc 24 — refetch monitor detail while the page is open. */
export function DeviceMonitorLiveRefresh({ locale }: { locale: Locale }) {
  useLiveRouterRefresh(DEVICE_MONITOR_LIVE_REFRESH_MS);

  return (
    <p className="text-sm text-muted" role="status">
      {t(locale, "ops.monitorLiveRefreshHint")}
    </p>
  );
}
