"use client";

import { useActionState, useState, type ReactNode } from "react";
import type { ActionState } from "@/lib/actions/state";
import { ActionFeedback } from "@/components/ui/ActionFeedback";
import { Spinner } from "@/components/ui/Feedback";
import { t, type Locale } from "@/lib/i18n";

export function ConfirmForm({
  locale,
  action,
  children,
  className,
  confirmLabel,
  successMessage,
}: {
  locale: Locale;
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
  confirmLabel?: string;
  successMessage?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [confirming, setConfirming] = useState(false);
  return (
    <form
      action={formAction}
      className={className}
      aria-busy={pending}
      onSubmit={(event) => {
        if (!confirming) {
          event.preventDefault();
          setConfirming(true);
        }
      }}
    >
      <fieldset disabled={pending} className="contents">
        {children}
        {confirming ? (
          <>
            <p className="text-xs text-ink-soft">{t(locale, "common.confirmDestructive")}</p>
            <button className="btn btn-danger w-full sm:w-auto" disabled={pending} type="submit">
              {pending ? (
                <>
                  <Spinner className="spinner spinner-inline" />
                  <span>{t(locale, "common.working")}</span>
                </>
              ) : (
                confirmLabel ?? t(locale, "common.confirm")
              )}
            </button>
          </>
        ) : null}
      </fieldset>
      <ActionFeedback locale={locale} pending={pending} state={state} successMessage={successMessage} />
    </form>
  );
}
