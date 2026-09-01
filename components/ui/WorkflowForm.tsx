"use client";

import { useActionState, useEffect, useState } from "react";
import type { ActionState } from "@/lib/actions/state";
import { ActionFeedback } from "@/components/ui/ActionFeedback";
import { Button, type ButtonVariant } from "@/components/ui/Button";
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
  variant?: ButtonVariant;
  needsReason?: boolean;
  successMessage?: string;
  pendingMessage?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [confirming, setConfirming] = useState(false);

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
        <Button
          type="submit"
          variant={variant}
          loading={pending}
          loadingLabel={t(locale, "common.working")}
        >
          {confirming ? t(locale, "common.confirm") : label}
        </Button>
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
