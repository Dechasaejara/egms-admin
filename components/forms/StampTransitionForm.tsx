"use client";

import { useActionState } from "react";
import { transitionStampsAction } from "@/lib/actions/stamps";
import { ErrorText, OkText } from "@/components/ui/Feedback";
import { t, actionError, type Locale } from "@/lib/i18n";

export function StampTransitionForm({
  kind,
  label,
  locale,
  danger,
}: {
  kind:
    | "allocate"
    | "deliver"
    | "affix"
    | "activate"
    | "in-market"
    | "destroy"
    | "revoke";
  label: string;
  locale: Locale;
  danger?: boolean;
}) {
  const bound = transitionStampsAction.bind(null, kind);
  const [state, action, pending] = useActionState(bound, {});
  return (
    <form
      action={action}
      className="card space-y-3 p-4"
      onSubmit={(event) => {
        if (danger && !window.confirm(t(locale, "common.confirmDestructive"))) {
          event.preventDefault();
        }
      }}
    >
      <p className="font-semibold text-ink">{label}</p>
      <label>
        <span className="label">{t(locale, "inventory.stampIds")}</span>
        <textarea className="field" name="stampIds" required />
      </label>
      <label>
        <span className="label">{t(locale, "inventory.reasonOptional")}</span>
        <input className="field" name="reason" />
      </label>
      <button
        className={danger ? "btn btn-danger w-full sm:w-auto" : "btn btn-primary w-full sm:w-auto"}
        disabled={pending}
      >
        {pending ? t(locale, "common.working") : label}
      </button>
      <ErrorText message={actionError(locale, state)} />
      {state.ok ? <OkText message={t(locale, "common.saved")} /> : null}
    </form>
  );
}
