"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { gatewayPollBackoffRemainingMs } from "@/lib/ui/gateway-backoff";

/**
 * Visibility-aware `router.refresh()` — skips when offline or in gateway backoff
 * so a dead API does not trigger RSC storms every few seconds.
 */
export function useLiveRouterRefresh(intervalMs: number, enabled = true) {
  const router = useRouter();

  useEffect(() => {
    if (!enabled || intervalMs <= 0) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    const schedule = (delayMs: number) => {
      if (cancelled) return;
      timer = setTimeout(() => {
        if (cancelled) return;

        const backoff = gatewayPollBackoffRemainingMs();
        if (backoff > 0) {
          schedule(backoff);
          return;
        }

        if (typeof navigator !== "undefined" && navigator.onLine === false) {
          schedule(intervalMs);
          return;
        }

        if (document.visibilityState === "visible") {
          router.refresh();
        }

        schedule(intervalMs);
      }, delayMs);
    };

    schedule(intervalMs);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [router, intervalMs, enabled]);
}