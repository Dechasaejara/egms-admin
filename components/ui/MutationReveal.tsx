"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function MutationReveal({
  locale,
  value,
  expiresAt,
  hintKey,
}: {
  locale: Locale;
  value: string;
  expiresAt?: string;
  /** When set (e.g. temporary password), show copy-once guidance above the value. */
  hintKey?: Parameters<typeof t>[1];
}) {
  const { show } = useToast();
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      show(t(locale, "grid.copied"), "ok");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      show(t(locale, "grid.copyFailed"), "error");
    }
  }

  return (
    <div className="mutation-reveal">
      {hintKey ? (
        <p className="mutation-reveal__hint text-sm text-muted">{t(locale, hintKey)}</p>
      ) : null}
      {expiresAt ? (
        <p className="mutation-reveal__expires text-sm text-muted">
          {t(locale, "users.temporaryPasswordExpires", {
            when: formatDate(expiresAt, locale),
          })}
        </p>
      ) : null}
      <pre className="mutation-reveal__value">{value}</pre>
      <div className="mutation-reveal__actions">
        <Button type="button" variant="secondary" size="sm" onClick={() => void copy()}>
          {copied ? t(locale, "grid.copied") : t(locale, "grid.copy")}
        </Button>
      </div>
    </div>
  );
}
