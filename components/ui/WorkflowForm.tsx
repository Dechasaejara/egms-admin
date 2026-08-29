"use client";

import { useActionState, useEffect, useState } from "react";
import type { ActionState } from "@/lib/actions/state";
import { ActionFeedback } from "@/components/ui/ActionFeedback";
import { Spinner } from "@/components/ui/Feedback";
import { t, type Locale } from "@/lib/i18n";

export function WorkflowForm({
  action,
  label,
  locale,
  variant = "primary",
  needsReason = false,
  successMessage,
  pendingMessage,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  label: string;
  locale: Locale;
  variant?: "primary" | "ghost" | "danger";
  needsReason?: boolean;
  successMessage?: string;
  pendingMessage?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [confirming, setConfirming] = useState(false);
  const className =
    variant === "danger"
      ? "btn btn-danger"
      : variant === "ghost"
        ? "btn btn-ghost"
        : "btn btn-primary";

  useEffect(() => {
    if (state.ok) setConfirming(false);
  }, [state.ok]);

  return (
    <form
      action={formAction}
      className="workflow-form flex w-full flex-col gap-2 sm:max-w-xs"
      aria-busy={pending}
      onSubmit={(event) => {
        if (variant === "danger" && !confirming) {
          event.preventDefault();
          setConfirming(true);
        }
      }}
    >
      <fieldset disabled={pending} className="contents">
        {needsReason || confirming ? (
          <label>
            <span className="label">{t(locale, "common.reason")}</span>
            <input
              className="field"
              name="reason"
              required={variant === "danger" || needsReason}
            />
          </label>
        ) : null}
        {confirming ? (
          <p className="text-xs text-ink-soft">{t(locale, "common.confirmDestructive")}</p>
        ) : null}
        <button className={className} disabled={pending} type="submit" aria-busy={pending}>
          {pending ? (
            <>
              <Spinner className="spinner spinner-inline" />
              <span>{t(locale, "common.working")}</span>
            </>
          ) : confirming ? (
            t(locale, "common.confirm")
          ) : (
            label
          )}
        </button>
      </fieldset>
      <ActionFeedback
        locale={locale}
        pending={pending}
        state={state}
        successMessage={successMessage}
        pendingMessage={pendingMessage}
      />
    </form>
  );
}
