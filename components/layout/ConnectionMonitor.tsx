"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/Toast";
import { t, type Locale } from "@/lib/i18n";

const CHECK_INTERVAL_MS = 4000;

export function ConnectionMonitor({ locale }: { locale: Locale }) {
  const { show } = useToast();
  const [online, setOnline] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let current = true;
    let seen = false;

    function report(next: boolean) {
      if (cancelled) return;
      const changed = seen && next !== current;
      const startedOffline = !seen && !next;
      current = next;
      seen = true;
      setOnline(next);
      if (!changed && !startedOffline) return;
      show(
        t(locale, next ? "connection.restored" : "connection.lost"),
        next ? "ok" : "error",
      );
    }

    function sync() {
      report(navigator.onLine);
    }

    function onVisible() {
      if (document.visibilityState === "hidden") return;
      sync();
    }

    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(sync, CHECK_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(timer);
    };
  }, [locale, show]);

  if (online) return null;

  return (
    <div className="connection-banner" role="alert">
      {t(locale, "connection.offlineBanner")}
    </div>
  );
}
