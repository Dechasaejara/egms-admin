"use client";

import { useEffect, useRef, useState } from "react";
import { useToast } from "@/components/ui/Toast";
import { t, type Locale } from "@/lib/i18n";

export function ConnectionMonitor({ locale }: { locale: Locale }) {
  const { show } = useToast();
  const [online, setOnline] = useState(true);
  const ready = useRef(false);

  useEffect(() => {
    setOnline(navigator.onLine);

    function onOnline() {
      setOnline(true);
      if (ready.current) {
        show(t(locale, "connection.restored"), "ok");
      }
    }

    function onOffline() {
      setOnline(false);
      if (ready.current) {
        show(t(locale, "connection.lost"), "error");
      }
    }

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    ready.current = true;

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [locale, show]);

  if (online) return null;

  return (
    <div className="connection-banner" role="alert">
      {t(locale, "connection.offlineBanner")}
    </div>
  );
}
