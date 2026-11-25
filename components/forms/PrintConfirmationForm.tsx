"use client";

import { setPrintConfirmationAction } from "@/lib/actions/operations";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";

export function PrintConfirmationForm({
  locale,
  deviceId,
  required,
  aside = false,
}: {
  locale: Locale;
  deviceId: string;
  required: boolean;
  aside?: boolean;
}) {
  return (
    <MutationForm
      action={setPrintConfirmationAction}
      locale={locale}
      className={aside ? "grid gap-3" : "page-panel page-form-grid"}
    >
      <input type="hidden" name="deviceId" value={deviceId} />
      <input type="hidden" name="required" value={required ? "0" : "1"} />
      <p className="text-sm leading-relaxed text-ink-soft">
        {required
          ? t(locale, "ops.printConfirmationOnHint")
          : t(locale, "ops.printConfirmationOffHint")}
      </p>
      <SubmitButton locale={locale} variant={required ? "ghost" : "primary"}>
        {required
          ? t(locale, "ops.printConfirmationDisable")
          : t(locale, "ops.printConfirmationEnable")}
      </SubmitButton>
    </MutationForm>
  );
}
