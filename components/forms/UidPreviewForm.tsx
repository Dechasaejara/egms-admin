"use client";

import { useActionState } from "react";
import { previewUidAction } from "@/lib/actions/uid";
import { ErrorText, OkText } from "@/components/ui/Feedback";
import { t, actionError, type Locale } from "@/lib/i18n";

export function UidPreviewForm({
  policyId,
  locale,
}: {
  policyId: string;
  locale: Locale;
}) {
  const [state, action, pending] = useActionState(
    previewUidAction.bind(null, policyId),
    {},
  );
  return (
    <form action={action} className="card space-y-3 p-5">
      <h2 className="font-semibold">{t(locale, "uid.preview")}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          <span className="label">{t(locale, "uid.orgCode")}</span>
          <input className="field" name="organizationCode" required />
        </label>
        <label>
          <span className="label">{t(locale, "uid.productCode")}</span>
          <input className="field" name="productCode" required />
        </label>
        <label>
          <span className="label">{t(locale, "uid.facilityCode")}</span>
          <input className="field" name="facilityCode" required />
        </label>
        <label>
          <span className="label">{t(locale, "uid.markingCode")}</span>
          <input className="field" name="markingTypeCode" required />
        </label>
      </div>
      <button className="btn btn-ghost w-full sm:w-auto" disabled={pending}>
        {pending ? t(locale, "common.previewing") : t(locale, "uid.previewAction")}
      </button>
      <ErrorText message={actionError(locale, state)} />
      {state.ok ? <OkText message={t(locale, "uid.previewReady")} /> : null}
      {state.preview ? (
        <pre className="overflow-auto rounded-lg bg-canvas p-3 text-xs">
          {JSON.stringify(state.preview, null, 2)}
        </pre>
      ) : null}
    </form>
  );
}
