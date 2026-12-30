"use client";

import {
  ActionFeedback,
  MutationReveal,
  FormErrors,
} from "@dechasaejara/react";
import {
  useActionState,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/actions/state";
import { useFormModal } from "@/components/ui/CreateModal";

import {
  Button,
  ButtonLink,
  type ButtonLayout,
  type ButtonSize,
  type ButtonTone,
  type ButtonVariant,
} from "@/components/ui/Button";

import {
  runClientFormValidation,
  type ClientFormValidatorKey,
} from "@/lib/validation/client-forms";
import { useWritesFrozen } from "@/components/platform/PlatformMode";
import {
  actionFeedbackError,
  actionFeedbackSuccess,
} from "@/components/ui/useActionToast";
import { formatDate } from "@/lib/format";
import { t, type Locale, type MessageKey } from "@/lib/i18n";

export function MutationForm({
  action,
  locale,
  className,
  children,
  successMessage,
  successKey,
  pendingMessage,
  validateKey,
  onSuccess,
  allowDuringFreeze = false,
  blockDuringFreeze = false,
  refreshOnSettle = false,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  locale: Locale;
  className?: string;
  children: ReactNode;
  successMessage?: string;
  successKey?: MessageKey | string;
  pendingMessage?: string;
  validateKey?: ClientFormValidatorKey;
  onSuccess?: () => void;
  /** Broadcast and other calls that stay open during a write freeze. */
  allowDuringFreeze?: boolean;
  /** CIP and maintenance windows stay blocked even for a super admin. */
  blockDuringFreeze?: boolean;
  /** Reload server data after the action, including when the gateway saved the batch but failed the response. */
  refreshOnSettle?: boolean;
}) {
  const frozen = useWritesFrozen({ allow: allowDuringFreeze, always: blockDuringFreeze });
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, {});
  const [clientErrors, setClientErrors] = useState<string[]>([]);
  const modal = useFormModal();
  const onModalSuccess = modal?.onSuccess;
  const wasPending = useRef(false);

  useEffect(() => {
    if (wasPending.current && !pending) {
      if (state.ok && !state.reveal) {
        onSuccess?.();
        onModalSuccess?.();
      }
      if (refreshOnSettle) router.refresh();
    }
    wasPending.current = pending;
  }, [pending, state.ok, state.reveal, onSuccess, onModalSuccess, refreshOnSettle, router]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    if (!form.checkValidity()) {
      event.preventDefault();
      form.reportValidity();
      return;
    }
    if (validateKey) {
      const result = runClientFormValidation(validateKey, form, locale);
      if (!result.ok) {
        event.preventDefault();
        setClientErrors(result.messages);
        return;
      }
    }
    setClientErrors([]);
  }

  return (
    <form
      id={modal?.formId}
      action={formAction}
      className={className}
      aria-busy={pending}
      onSubmit={onSubmit}
    >
      {frozen ? <p className="platform-freeze-note">{t(locale, "platform.writesPaused")}</p> : null}
      {clientErrors.length ? (
        <FormErrors
          title={t(locale, "validation.formErrors")}
          messages={clientErrors}
        />
      ) : null}
      {actionFeedbackError(locale, state) ? (
        <FormErrors
          title={t(locale, "validation.formErrors")}
          messages={[
            actionFeedbackError(locale, state)!,
            ...(state.errorDetails ?? []),
          ].filter((message, index, all) => all.indexOf(message) === index)}
        />
      ) : null}
      <fieldset disabled={pending || frozen} className="contents">
        {children}
      </fieldset>
      <ActionFeedback
        locale={locale}
        pending={pending}
        state={{
          ok: state.ok,
        }}
        successMessage={
          state.ok
            ? actionFeedbackSuccess(
                locale,
                state,
                successMessage ?? (successKey ? t(locale, successKey) : undefined),
              )
            : undefined
        }
        pendingMessage={pendingMessage}
      />
      {state.reveal ? (
        <MutationReveal
          locale={locale}
          value={state.reveal}
          expiresAt={state.revealExpiresAt}
          expiresLabel={
            state.revealExpiresAt
              ? t(locale, "users.temporaryPasswordExpires", {
                  when: formatDate(state.revealExpiresAt, locale),
                })
              : undefined
          }
          hint={
            state.revealKind === "temporaryPassword"
              ? t(locale, "users.temporaryPasswordHint")
              : undefined
          }
        />
      ) : null}
      {state.detailHref ? (
        <ButtonLink
          href={state.detailHref}
          variant="secondary"
          className="mt-3"
        >
          {t(locale, (state.detailLabelKey as Parameters<typeof t>[1]) ?? "ops.openRegisteredDevice")}
        </ButtonLink>
      ) : null}
    </form>
  );
}

export function SubmitButton({
  locale,
  children,
  variant = "primary",
  layout = "full",
  tone = "default",
  size = "md",
  className,
  label,
  pendingLabel,
  icon,
  disabled,
}: {
  locale: Locale;
  children: ReactNode;
  variant?: ButtonVariant;
  layout?: ButtonLayout;
  tone?: ButtonTone;
  size?: ButtonSize;
  className?: string;
  label?: string;
  pendingLabel?: string;
  icon?: ReactNode;
  disabled?: boolean;
}) {
  const modal = useFormModal();
  const { pending } = useFormStatus();
  const loadingLabel = pendingLabel ?? t(locale, "common.working");
  const liftToFooter = Boolean(modal);

  useLayoutEffect(() => {
    if (!modal) return;

    modal.setFooter(
      <Button
        type="submit"
        form={modal.formId}
        variant={variant}
        layout="inline"
        tone={tone}
        size={size}
        className={className}
        icon={icon}
        loading={pending}
        loadingLabel={loadingLabel}
        aria-label={label}
        disabled={disabled || pending}
      >
        {children}
      </Button>,
    );

    return () => modal.setFooter(null);
  }, [
    modal,
    variant,
    tone,
    size,
    className,
    icon,
    pending,
    loadingLabel,
    label,
    disabled,
    children,
  ]);

  if (liftToFooter) return null;

  return (
    <Button
      type="submit"
      variant={variant}
      layout={layout}
      tone={tone}
      size={size}
      className={className}
      icon={icon}
      loading={pending}
      loadingLabel={loadingLabel}
      aria-label={label}
      disabled={disabled || pending}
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
