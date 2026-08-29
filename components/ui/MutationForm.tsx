"use client";

import { useActionState, useEffect, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/actions/state";
import { useCreateModalSuccess } from "@/components/ui/CreateModal";
import { ActionFeedback } from "@/components/ui/ActionFeedback";
import { Spinner } from "@/components/ui/Feedback";
import { t, type Locale } from "@/lib/i18n";

export function MutationForm({
  action,
  locale,
  className,
  children,
  successMessage,
  pendingMessage,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  locale: Locale;
  className?: string;
  children: ReactNode;
  successMessage?: string;
  pendingMessage?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const onModalSuccess = useCreateModalSuccess();

  useEffect(() => {
    if (state.ok && onModalSuccess) {
      onModalSuccess();
    }
  }, [state.ok, onModalSuccess]);

  return (
    <form action={formAction} className={className} aria-busy={pending}>
      <fieldset disabled={pending} className="contents">
        {children}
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

export function SubmitButton({
  locale,
  children,
  className = "btn btn-primary w-full sm:w-auto",
  label,
  pendingLabel,
}: {
  locale: Locale;
  children: ReactNode;
  className?: string;
  label?: string;
  pendingLabel?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      className={className}
      disabled={pending}
      type="submit"
      aria-label={label}
      aria-busy={pending}
    >
      {pending ? (
        <>
          <Spinner className="spinner spinner-inline" />
          <span>{pendingLabel ?? t(locale, "common.working")}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}

export function FilterForm({
  locale,
  children,
  className = "flex flex-col gap-2 sm:flex-row",
  submitLabel,
}: {
  locale: Locale;
  children: ReactNode;
  className?: string;
  submitLabel?: string;
}) {
  return (
    <form className={className}>
      {children}
      <SubmitButton locale={locale} className="btn btn-ghost w-full sm:w-auto">
        {submitLabel ?? t(locale, "common.search")}
      </SubmitButton>
    </form>
  );
}
