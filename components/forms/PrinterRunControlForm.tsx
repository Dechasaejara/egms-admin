"use client";

import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import { printerRunCommandAction } from "@/lib/actions/operations";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";

export function PrinterRunControlForm({
  locale,
  deviceId,
  canStart,
  canStop,
  aside,
}: {
  locale: Locale;
  deviceId: string;
  canStart: boolean;
  canStop: boolean;
  aside?: boolean;
}) {
  return (
    <div className={aside ? "grid gap-3" : "flex flex-wrap gap-3"}>
      <MutationForm
        action={printerRunCommandAction.bind(null, deviceId, "START")}
        locale={locale}
        refreshOnSettle
        className={aside ? undefined : "inline-flex"}
      >
        <SubmitButton locale={locale} variant="primary" disabled={!canStart}>
          {t(locale, "devicesDetail.startPrintRun")}
        </SubmitButton>
      </MutationForm>
      <MutationForm
        action={printerRunCommandAction.bind(null, deviceId, "STOP")}
        locale={locale}
        refreshOnSettle
        className={aside ? undefined : "inline-flex"}
      >
        <SubmitButton locale={locale} variant="secondary" disabled={!canStop}>
          {t(locale, "devicesDetail.stopPrintRun")}
        </SubmitButton>
      </MutationForm>
    </div>
  );
}
