"use client";

import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/actions/state";
import { ErrorText, OkText } from "@/components/ui/Feedback";
import { t, actionError, type Locale } from "@/lib/i18n";

export function MutationForm({
  action,
  locale,
  className,
  children,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  locale: Locale;
  className?: string;
  children: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className={className} aria-busy={pending}>
      <fieldset disabled={pending} className="contents">
        {children}
      </fieldset>
      <div className="col-span-full flex flex-col gap-2">
        <ErrorText message={actionError(locale, state)} />
        {state.ok ? <OkText message={t(locale, "common.saved")} /> : null}
      </div>
    </form>
  );
}

export function SubmitButton({
  locale,
  children,
  className = "btn btn-primary w-full sm:w-auto",
  label,
}: {
  locale: Locale;
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      className={className}
      disabled={pending}
      type="submit"
      aria-label={label}
    >
      {pending ? t(locale, "common.working") : children}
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
