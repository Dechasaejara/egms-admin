"use client";

import { useActionState, useEffect, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/actions/state";
import { useCreateModalSuccess } from "@/components/ui/CreateModal";
import { ActionFeedback } from "@/components/ui/ActionFeedback";
import { Button, type ButtonLayout, type ButtonVariant } from "@/components/ui/Button";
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
  variant = "primary",
  layout = "full",
  className,
  label,
  pendingLabel,
}: {
  locale: Locale;
  children: ReactNode;
  variant?: ButtonVariant;
  layout?: ButtonLayout;
  className?: string;
  label?: string;
  pendingLabel?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant={variant}
      layout={layout}
      className={className}
      loading={pending}
      loadingLabel={pendingLabel ?? t(locale, "common.working")}
      aria-label={label}
    >
      {children}
    </Button>
  );
}

export function FilterForm({
  locale,
  children,
  className = "flex flex-col gap-2 sm:flex-row",
  submitLabel,
  method = "get",
}: {
  locale: Locale;
  children: ReactNode;
  className?: string;
  submitLabel?: string;
  method?: "get" | "post";
}) {
  return (
    <form method={method} className={className}>
      {children}
      <SubmitButton locale={locale} variant="ghost" layout="full">
        {submitLabel ?? t(locale, "common.search")}
      </SubmitButton>
    </form>
  );
}
