"use client";

import { useActionState } from "react";
import {
  fieldVerifyAction,
  lookupReportAction,
  publicVerifyAction,
  reportSuspiciousAction,
} from "@/lib/actions/verification";
import { ErrorText, OkText } from "@/components/ui/Feedback";
import { Field } from "@/components/ui/Bilingual";
import { t, actionError, type Locale } from "@/lib/i18n";

function Result({ value }: { value: unknown }) {
  if (!value) return null;
  return (
    <pre className="overflow-auto rounded-lg bg-canvas p-3 font-mono text-xs">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

export function VerificationTools({ locale }: { locale: Locale }) {
  const [publicState, publicAction, publicPending] = useActionState(publicVerifyAction, {});
  const [fieldState, fieldAction, fieldPending] = useActionState(fieldVerifyAction, {});
  const [reportState, reportAction, reportPending] = useActionState(reportSuspiciousAction, {});
  const [lookupState, lookupAction, lookupPending] = useActionState(lookupReportAction, {});

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <form action={publicAction} className="card space-y-3 p-5">
        <h2 className="font-semibold">{t(locale, "verification.publicVerify")}</h2>
        <Field label={t(locale, "verification.identifier")}>
          <input className="field font-mono" name="identifier" required />
        </Field>
        <button className="btn btn-primary w-full sm:w-fit" disabled={publicPending}>
          {publicPending ? t(locale, "common.working") : t(locale, "verification.publicVerify")}
        </button>
        <ErrorText message={actionError(locale, publicState)} />
        {publicState.ok ? <OkText message={t(locale, "common.saved")} /> : null}
        <Result value={publicState.result} />
      </form>
      <form action={fieldAction} className="card space-y-3 p-5">
        <h2 className="font-semibold">{t(locale, "verification.fieldVerify")}</h2>
        <Field label={t(locale, "verification.identifier")}>
          <input className="field font-mono" name="identifier" required />
        </Field>
        <button className="btn btn-primary w-full sm:w-fit" disabled={fieldPending}>
          {fieldPending ? t(locale, "common.working") : t(locale, "verification.fieldVerify")}
        </button>
        <ErrorText message={actionError(locale, fieldState)} />
        <Result value={fieldState.result} />
      </form>
      <form action={reportAction} className="card space-y-3 p-5">
        <h2 className="font-semibold">{t(locale, "verification.report")}</h2>
        <Field label={t(locale, "verification.identifier")}>
          <input className="field font-mono" name="identifier" required />
        </Field>
        <Field label={t(locale, "common.reason")}>
          <input className="field" name="reason" required />
        </Field>
        <Field label={t(locale, "common.notes")}>
          <textarea className="field" name="description" />
        </Field>
        <button className="btn btn-ghost w-full sm:w-fit" disabled={reportPending}>
          {reportPending ? t(locale, "common.working") : t(locale, "verification.report")}
        </button>
        <ErrorText message={actionError(locale, reportState)} />
        <Result value={reportState.result} />
      </form>
      <form action={lookupAction} className="card space-y-3 p-5">
        <h2 className="font-semibold">{t(locale, "verification.publicReference")}</h2>
        <Field label={t(locale, "verification.publicReference")}>
          <input className="field font-mono" name="publicReference" required />
        </Field>
        <button className="btn btn-ghost w-full sm:w-fit" disabled={lookupPending}>
          {lookupPending ? t(locale, "common.working") : t(locale, "common.lookUp")}
        </button>
        <ErrorText message={actionError(locale, lookupState)} />
        <Result value={lookupState.result} />
      </form>
    </div>
  );
}
