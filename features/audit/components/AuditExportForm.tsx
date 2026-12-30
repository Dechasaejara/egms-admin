"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import type { AuditDateRange } from "@/features/audit/audit-query";
import { t, type Locale } from "@/lib/i18n";

export function AuditExportForm({
  locale,
  range,
  organizationId,
}: {
  locale: Locale;
  range: AuditDateRange;
  organizationId?: string;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onExport() {
    setPending(true);
    setError(null);
    const params = new URLSearchParams({ from: range.from, to: range.to });
    if (organizationId) params.set("organizationId", organizationId);
    try {
      const response = await fetch(`/api/audit-export?${params.toString()}`);
      if (!response.ok) {
        let message = t(locale, "ops.auditExportFailed");
        try {
          const payload = (await response.json()) as { error?: string };
          if (payload.error?.trim()) message = payload.error.trim();
        } catch {
          /* keep fallback */
        }
        setError(message);
        return;
      }
      const blob = await response.blob();
      const filename =
        response.headers
          .get("content-disposition")
          ?.match(/filename="?([^";]+)"?/)?.[1] ?? "audit-events.csv";
      const href = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = href;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(href);
    } catch {
      setError(t(locale, "ops.auditExportFailed"));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mb-2 flex flex-wrap items-end gap-3">
      <Button
        type="button"
        variant="ghost"
        loading={pending}
        loadingLabel={t(locale, "common.working")}
        onClick={() => void onExport()}
      >
        {t(locale, "ops.auditExport")}
      </Button>
      {error ? (
        <p className="agency-field-error text-sm" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
