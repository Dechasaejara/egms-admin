"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";

const DEFAULT_DURATION_MS = 500;

export function easeOutCubic(t: number) {
  const clamped = Math.min(1, Math.max(0, t));
  return 1 - (1 - clamped) ** 3;
}

export function formatCounterValue(value: number, locale: Locale) {
  if (!Number.isFinite(value)) return "—";
  return Math.round(value).toLocaleString(locale === "am" ? "am-ET" : "en-US");
}

export function shouldSkipCounterAnimation(options?: {
  reducedMotion?: boolean;
  ssr?: boolean;
}) {
  if (options?.ssr) return true;
  if (options?.reducedMotion) return true;
  return false;
}

function readReducedMotion() {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function AnimatedCounter({
  value,
  locale,
  durationMs = DEFAULT_DURATION_MS,
  className,
}: {
  value: number;
  locale: Locale;
  durationMs?: number;
  className?: string;
}) {
  const safeValue = Number.isFinite(value) ? value : 0;
  const finalLabel = formatCounterValue(safeValue, locale);
  const [display, setDisplay] = useState(finalLabel);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) {
      setDisplay(finalLabel);
      return;
    }

    if (
      shouldSkipCounterAnimation({
        reducedMotion: readReducedMotion(),
      })
    ) {
      setDisplay(finalLabel);
      return;
    }

    let frame = 0;
    const start = performance.now();
    const from = 0;
    const to = safeValue;

    const tick = (now: number) => {
      const progress = easeOutCubic((now - start) / durationMs);
      const next = from + (to - from) * progress;
      setDisplay(formatCounterValue(next, locale));
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setDisplay(finalLabel);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [durationMs, finalLabel, locale, mounted, safeValue]);

  return (
    <span className={className} style={{ fontVariantNumeric: "tabular-nums" }}>
      {display}
    </span>
  );
}
