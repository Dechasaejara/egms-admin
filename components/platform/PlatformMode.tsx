"use client";

import { createContext, useContext, type ReactNode } from "react";
import { formatDateTime } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import type { PlatformStatus } from "@/lib/api/types";

type PlatformModeValue = {
  restrictsWrites: boolean;
  adminBypass: boolean;
};

const PlatformModeContext = createContext<PlatformModeValue>({
  restrictsWrites: false,
  adminBypass: false,
});

export function PlatformModeProvider({
  restrictsWrites,
  adminBypass,
  children,
}: PlatformModeValue & { children: ReactNode }) {
  return (
    <PlatformModeContext.Provider value={{ restrictsWrites, adminBypass }}>
      {children}
    </PlatformModeContext.Provider>
  );
}

export function useWritesFrozen(options?: { allow?: boolean; always?: boolean }) {
  const { restrictsWrites, adminBypass } = useContext(PlatformModeContext);
  if (!restrictsWrites) return false;
  if (options?.allow) return false;
  if (options?.always) return true;
  if (adminBypass) return false;
  return true;
}

function modeLabel(locale: Locale, mode?: string) {
  switch (mode) {
    case "NOTICE":
      return t(locale, "platform.modeNotice");
    case "DEGRADED":
      return t(locale, "platform.modeDegraded");
    case "READ_ONLY":
      return t(locale, "platform.modeReadOnly");
    case "MAINTENANCE":
      return t(locale, "platform.modeMaintenance");
    default:
      return mode || t(locale, "platform.modeNotice");
  }
}

function tone(mode?: string) {
  if (mode === "MAINTENANCE") return "maintenance";
  if (mode === "NOTICE") return "info";
  return "warning";
}

export function PlatformBanner({
  locale,
  status,
}: {
  locale: Locale;
  status: PlatformStatus | null;
}) {
  if (!status || status.mode === "NORMAL") return null;
  return (
    <div className={`platform-banner platform-banner-${tone(status.mode)}`} role="status">
      <p className="platform-banner-title">{status.title || modeLabel(locale, status.mode)}</p>
      {status.message ? <p className="platform-banner-message">{status.message}</p> : null}
      {status.endsAt ? (
        <p className="platform-banner-meta">
          {t(locale, "platform.endsAt", { time: formatDateTime(status.endsAt, locale) })}
        </p>
      ) : null}
      {status.restrictsWrites ? (
        <p className="platform-banner-meta">{t(locale, "platform.writesPaused")}</p>
      ) : null}
    </div>
  );
}
