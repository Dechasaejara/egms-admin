"use client";

import { useEffect, useState } from "react";
import { isPendingPullJobStatus } from "@/features/devices/monitor-pull";
import { t, type Locale } from "@/lib/i18n";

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

export function PullExpiryCell({
  locale,
  status,
  expiresAt,
  formattedExpires,
}: {
  locale: Locale;
  status: unknown;
  expiresAt?: string;
  formattedExpires: string;
}) {
  const pending = isPendingPullJobStatus(status);
  const [left, setLeft] = useState<number | null>(
    pending && expiresAt ? secondsLeft(expiresAt) : null,
  );

  useEffect(() => {
    if (!pending || !expiresAt) return;
    const tick = () => setLeft(secondsLeft(expiresAt));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [pending, expiresAt]);

  if (!pending || !expiresAt) {
    return <span className="text-sm">{formattedExpires}</span>;
  }

  if (left == null) {
    return <span className="text-sm">{formattedExpires}</span>;
  }

  return (
    <span className="text-sm" aria-live="polite">
      <span className="block font-medium tabular-nums">
        {left > 0
          ? t(locale, "ops.pullExpiresIn", { time: formatCountdown(left) })
          : t(locale, "ops.pullExpiredHint")}
      </span>
      <span className="block text-ink-soft">{formattedExpires}</span>
    </span>
  );
}
