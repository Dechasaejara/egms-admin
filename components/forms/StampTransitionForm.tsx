"use client";

import { useActionState } from "react";
import { transitionStampsAction } from "@/lib/actions/stamps";
import { ActionButton } from "@/components/ui/Feedback";
import { ActionFeedback } from "@/components/ui/ActionFeedback";
import { t, type Locale } from "@/lib/i18n";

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
      className="page-panel space-y-3"
      aria-busy={pending}
      onSubmit={(event) => {
        if (danger && !window.confirm(t(locale, "common.confirmDestructive"))) {
          event.preventDefault();
        }
      }}
    >
      <fieldset disabled={pending} className="contents space-y-3">
        <p className="font-semibold text-ink">{label}</p>
        <label>
          <span className="label">{t(locale, "inventory.stampIds")}</span>
          <textarea className="field" name="stampIds" required />
        </label>
        <label>
          <span className="label">{t(locale, "inventory.reasonOptional")}</span>
          <input className="field" name="reason" />
        </label>
        <ActionButton
          locale={locale}
          pending={pending}
          className={danger ? "btn btn-danger w-full sm:w-auto" : "btn btn-primary w-full sm:w-auto"}
        >
          {label}
        </ActionButton>
      </fieldset>
      <ActionFeedback locale={locale} pending={pending} state={state} />
    </form>
  );
}
