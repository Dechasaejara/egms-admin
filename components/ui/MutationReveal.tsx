"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { t, type Locale } from "@/lib/i18n";

export function MutationReveal({ locale, value }: { locale: Locale; value: string }) {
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
      <pre className="mutation-reveal__value">{value}</pre>
      <div className="mutation-reveal__actions">
        <Button type="button" variant="secondary" size="sm" onClick={() => void copy()}>
          {copied ? t(locale, "grid.copied") : t(locale, "grid.copy")}
        </Button>
      </div>
    </div>
  );
}
