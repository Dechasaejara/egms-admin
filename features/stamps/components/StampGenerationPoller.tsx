"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { t, type Locale } from "@/lib/i18n";

const POLL_MS = 3000;

/** Documented job/batch progress refresh — explicit stamp generation UIs only. */
export function StampGenerationPoller({
  locale,
  active,
  showMessage = true,
}: {
  locale: Locale;
  active: boolean;
  showMessage?: boolean;
}) {
  const router = useRouter();

  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => router.refresh(), POLL_MS);
    return () => window.clearInterval(timer);
  }, [active, router]);

  if (!active) return null;
  if (!showMessage) return null;
  return <p className="text-sm text-ink-soft">{t(locale, "stamps.generationPolling")}</p>;
}