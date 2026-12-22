"use client";

import { useEffect, useState } from "react";
import { t, type Locale } from "@/lib/i18n";
import { LIVE_REFRESH_MS } from "@/lib/ui/live-refresh-ms";
import { useLiveRouterRefresh } from "@/lib/ui/use-live-router-refresh";

const DEFAULT_TTL_SECONDS = 900;

function secondsLeft(expiresAt: string) {
  const end = Date.parse(expiresAt);
  if (!Number.isFinite(end)) return null;
  return Math.max(0, Math.ceil((end - Date.now()) / 1000));
}

function formatCountdown(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function PrintPoolPullCountdown({
  locale,
  expiresAt,
  ttlSeconds = DEFAULT_TTL_SECONDS,
}: {
  locale: Locale;
  expiresAt?: string | null;
  ttlSeconds?: number;
}) {
  const [left, setLeft] = useState<number | null>(
    expiresAt ? secondsLeft(expiresAt) : null,
  );

  useEffect(() => {
    if (!expiresAt) return;
    const tick = () => setLeft(secondsLeft(expiresAt));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt]);

  if (!expiresAt) {
    return (
      <p className="text-sm text-ink-soft" role="status">
        {t(locale, "ops.pullTtlDefault", { seconds: ttlSeconds })}
      </p>
    );
  }

  if (left == null) return null;

  return (
    <p className="text-sm text-ink-soft" role="status" aria-live="polite">
      {left > 0
        ? t(locale, "ops.pullExpiresIn", { time: formatCountdown(left) })
        : t(locale, "ops.pullExpiredHint")}
    </p>
  );
}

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
