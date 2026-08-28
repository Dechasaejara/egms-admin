"use client";

import { useActionState, useState } from "react";
import type { ActionState } from "@/lib/actions/state";
import { ErrorText, OkText } from "@/components/ui/Feedback";
import { t, actionError, type Locale } from "@/lib/i18n";

export function WorkflowForm({
  action,
  label,
  locale,
  variant = "primary",
  needsReason = false,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  label: string;
  locale: Locale;
  variant?: "primary" | "ghost" | "danger";
  needsReason?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [confirming, setConfirming] = useState(false);
  const className =
    variant === "danger"
      ? "btn btn-danger"
      : variant === "ghost"
        ? "btn btn-ghost"
        : "btn btn-primary";

  return (
    <form
      action={formAction}
      className="flex w-full flex-col gap-2 sm:max-w-xs"
      onSubmit={(event) => {
        if (variant === "danger" && !confirming) {
          event.preventDefault();
          setConfirming(true);
        }
      }}
    >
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
      <button className={className} disabled={pending} type="submit">
        {pending
          ? t(locale, "common.working")
          : confirming
            ? t(locale, "common.confirm")
            : label}
      </button>
      <ErrorText message={actionError(locale, state)} />
      {state.ok ? <OkText message={t(locale, "common.saved")} /> : null}
    </form>
  );
}
