"use client";

import { useActionState, useState, type ReactNode } from "react";
import type { ActionState } from "@/lib/actions/state";
import { ActionFeedback } from "@/components/ui/ActionFeedback";
import { Button } from "@/components/ui/Button";
import { MutationReveal } from "@/components/ui/MutationReveal";
import { t, type Locale } from "@/lib/i18n";

export function ConfirmForm({
  locale,
  action,
  children,
  className,
  confirmLabel,
  successMessage,
  confirmHint,
}: {
  locale: Locale;
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
  confirmLabel?: string;
  successMessage?: string;
  /** Shown when the operator confirms (e.g. reset-password warning). */
  confirmHint?: string;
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
            <p className="text-xs text-ink-soft">
              {confirmHint ?? t(locale, "common.confirmDestructive")}
            </p>
            <Button
              type="submit"
              variant="danger"
              layout="full"
              loading={pending}
              loadingLabel={t(locale, "common.working")}
            >
              {confirmLabel ?? t(locale, "common.confirm")}
            </Button>
          </>
        ) : null}
      </fieldset>
      <ActionFeedback locale={locale} pending={pending} state={state} successMessage={successMessage} />
      {state.reveal ? (
        <MutationReveal
          locale={locale}
          value={state.reveal}
          expiresAt={state.revealExpiresAt}
          hintKey="users.temporaryPasswordHint"
        />
      ) : null}
    </form>
  );
}
