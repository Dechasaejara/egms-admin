"use client";

import { useActionState, useState, type ReactNode } from "react";
import type { ActionState } from "@/lib/actions/state";
import { ErrorText } from "@/components/ui/Feedback";
import { t, actionError, type Locale } from "@/lib/i18n";

export function ConfirmForm({
  locale,
  action,
  children,
  className,
}: {
  locale: Locale;
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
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
      </fieldset>
      {confirming ? (
        <p className="text-xs text-ink-soft">{t(locale, "common.confirmDestructive")}</p>
      ) : null}
      <ErrorText message={actionError(locale, state)} />
    </form>
  );
}
