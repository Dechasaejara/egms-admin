"use client";

import { AdminStatusBadge } from "@dechasaejara/react";
import { statusLabel, type Locale } from "@/lib/i18n";
import { statusTone } from "@/lib/status";

export function StatusBadge({
  status,
  locale = "en",
}: {
  status?: string | null;
  locale?: Locale;
}) {
  return (
    <AdminStatusBadge
      status={status}
      label={statusLabel(locale, status)}
      tone={statusTone(status)}
    />
  );
}
