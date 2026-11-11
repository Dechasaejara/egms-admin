"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { formatDateTime } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import type { PlatformNotice, PlatformStatus } from "@/lib/api/types";

type PlatformModeValue = {
  restrictsWrites: boolean;
  adminBypass: boolean;
  setRestrictsWrites: (next: boolean) => void;
};

const PlatformModeContext = createContext<PlatformModeValue>({
  restrictsWrites: false,
  adminBypass: false,
  setRestrictsWrites: () => {},
});

export function PlatformModeProvider({
  restrictsWrites: initialRestrictsWrites = false,
  adminBypass,
  modeSync,
  children,
}: {
  restrictsWrites?: boolean;
  adminBypass: boolean;
  /** Streamed RSC slot (`ShellPlatformModeNotifier`) — patches write-freeze when platform loads. */
  modeSync?: ReactNode;
  children: ReactNode;
}) {
  const [restrictsWrites, setRestrictsWrites] = useState(initialRestrictsWrites);
  const value = useMemo(
    () => ({ restrictsWrites, adminBypass, setRestrictsWrites }),
    [adminBypass, restrictsWrites],
  );
  return (
    <PlatformModeContext.Provider value={value}>
      {modeSync}
      {children}
    </PlatformModeContext.Provider>
  );
}

/** Rendered from streamed shell reference — aligns forms with `PlatformBanner`. */
export function PlatformModeStatePatch({
  restrictsWrites,
}: {
  restrictsWrites: boolean;
}) {
  const { setRestrictsWrites } = useContext(PlatformModeContext);
  useEffect(() => {
    setRestrictsWrites(restrictsWrites);
  }, [restrictsWrites, setRestrictsWrites]);
  return null;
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

function noticeLine(locale: Locale, notice: PlatformNotice, restrictsWrites?: boolean) {
  const bits = [
    notice.title || modeLabel(locale, notice.mode),
    notice.message,
    notice.endsAt
      ? t(locale, "platform.endsAt", { time: formatDateTime(notice.endsAt, locale) })
      : "",
    restrictsWrites ? t(locale, "platform.writesPaused") : "",
  ].filter(Boolean);
  return bits.join(" — ");
}

export function PlatformBanner({
  locale,
  status,
}: {
  locale: Locale;
  status: PlatformStatus | null;
}) {
  if (!status) return null;
  const extra = (status.notices ?? [])
    .filter((notice) => notice.mode && notice.mode !== "NORMAL" && notice.message !== status.message)
    .map((notice) => noticeLine(locale, notice));
  const primary =
    status.mode === "NORMAL" && !status.message && !status.title
      ? ""
      : noticeLine(locale, status, status.restrictsWrites);
  const text = [primary, ...extra].filter(Boolean).join("   ·   ");
  if (status.mode === "NORMAL" && !text) return null;
  return (
    <div className={`platform-banner platform-banner-${tone(status.mode)}`} role="status">
      <p className="platform-banner-label">{modeLabel(locale, status.mode)}</p>
      <div className="platform-banner-marquee">
        <p className="platform-banner-track">
          <span>{text}</span>
          <span aria-hidden="true">{text}</span>
        </p>
      </div>
    </div>
  );
}
