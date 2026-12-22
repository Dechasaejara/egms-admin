"use client";

import { useState } from "react";
import { Field } from "@/components/ui/Bilingual";
import { Button } from "@/components/ui/Button";
import { t, type Locale } from "@/lib/i18n";
import type { MaxIssueQuantity } from "@/features/system-config/system-config";

export function UidIssueQuantityField({
  locale,
  remaining,
  maxIssueQuantity,
}: {
  locale: Locale;
  remaining: number;
  maxIssueQuantity: MaxIssueQuantity;
}) {
  const numericCap = typeof maxIssueQuantity === "number" ? maxIssueQuantity : null;
  const maxBlocked = numericCap != null && remaining > numericCap;
  const inputMax = numericCap != null ? Math.min(remaining, numericCap) : remaining;
  const [useMax, setUseMax] = useState(!maxBlocked);

  return (
    <Field label={t(locale, "common.quantity")}>
      <input type="hidden" name="quantity" value="max" disabled={!useMax} />
      <div className="flex flex-wrap items-center gap-2">
        <input
          className="field min-w-0 flex-1"
          name="quantity"
          type="number"
          min={1}
          max={inputMax}
          step={1}
          required={!useMax}
          disabled={useMax}
          defaultValue={Math.max(1, Math.min(remaining, inputMax))}
        />
        <button
          type="button"
          className="btn btn-secondary"
          disabled={maxBlocked}
          aria-pressed={useMax}
          onClick={() => setUseMax((current) => !current)}
        >
          {t(locale, "uid.issueMax")}
        </button>
      </div>
      <p className="mt-1 text-xs text-ink-soft">
        {maxBlocked
          ? t(locale, "uid.issueMaxDisabled", { cap: numericCap ?? 0, remaining })
          : t(locale, "uid.issueQuantityHint", {
              remaining,
              cap:
                numericCap == null
                  ? t(locale, "admin.maxIssueQuantityMax")
                  : String(numericCap),
            })}
      </p>
    </Field>
  );
}
