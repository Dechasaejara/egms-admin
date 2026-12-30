"use client";

import { useActionState } from "react";
import { previewUidAction } from "@/lib/actions/uid";
import { ActionButton } from "@/components/ui/Button";
import { ActionFeedback } from "@dechasaejara/react";
import {
  actionFeedbackError,
  actionFeedbackSuccess,
} from "@/components/ui/useActionToast";
import { t, type Locale } from "@/lib/i18n";

function previewValues(preview: unknown): string[] {
  if (!preview) return [];
  if (Array.isArray(preview)) {
    return preview.map((item) =>
      typeof item === "string" ? item : JSON.stringify(item),
    );
  }
  if (typeof preview === "object") {
    const record = preview as Record<string, unknown>;
    const uids = record.uids ?? record.samples ?? record.values;
    if (Array.isArray(uids)) {
      return uids.map((item) => (typeof item === "string" ? item : String(item)));
    }
  }
  return [JSON.stringify(preview, null, 2)];
}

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
  const samples = state.preview ? previewValues(state.preview) : [];

  return (
    <form action={action} className="uid-preview-form page-panel page-form-grid" aria-busy={pending}>
      <fieldset disabled={pending} className="contents">
        <label>
          <span className="label">{t(locale, "uid.orgCode")}</span>
          <input className="field" name="organizationCode" required autoComplete="off" />
        </label>
        <label>
          <span className="label">{t(locale, "uid.productCode")}</span>
          <input className="field" name="productCode" required autoComplete="off" />
        </label>
        <label>
          <span className="label">{t(locale, "uid.facilityCode")}</span>
          <input className="field" name="facilityCode" required autoComplete="off" />
        </label>
        <label>
          <span className="label">{t(locale, "uid.markingCode")}</span>
          <input className="field" name="markingTypeCode" required autoComplete="off" />
        </label>
        <label>
          <span className="label">{t(locale, "uid.previewCount")}</span>
          <input className="field" name="count" type="number" min={1} max={10} defaultValue={3} />
        </label>
        <ActionButton
          locale={locale}
          pending={pending}
          variant="ghost"
          className="page-form-grid-span-2 sm:w-fit"
          pendingLabel={t(locale, "common.previewing")}
        >
          {t(locale, "uid.previewAction")}
        </ActionButton>
      </fieldset>
      <div className="page-form-grid-span-2">
        <ActionFeedback
          locale={locale}
          pending={pending}
          state={{
            ok: state.ok,
            error: actionFeedbackError(locale, state),
          }}
          successMessage={actionFeedbackSuccess(
            locale,
            state,
            state.ok ? t(locale, "uid.previewReady") : undefined,
          )}
          pendingMessage={t(locale, "common.previewing")}
        />
      </div>
      {samples.length ? (
        <div className="page-form-grid-span-2 space-y-2">
          <p className="label">{t(locale, "uid.previewSamples")}</p>
          <ul className="uid-preview-samples">
            {samples.map((sample, index) => (
              <li key={`${sample}-${index}`}>{sample}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </form>
  );
}
