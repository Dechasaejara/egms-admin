"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { ActionState } from "@/lib/actions/state";
import { ActionFeedback, FormErrors } from "@dechasaejara/react";
import { Button, type ButtonAppearance, type ButtonVariant } from "@/components/ui/Button";
import {
  actionFeedbackError,
  actionFeedbackSuccess,
} from "@/components/ui/useActionToast";
import { t, type Locale } from "@/lib/i18n";

export function WorkflowForm({
  action,
  label,
  locale,
  variant = "primary",
  appearance,
  needsReason = false,
  reasonField = true,
  successMessage,
  pendingMessage,
  onSuccess,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  label: string;
  locale: Locale;
  variant?: ButtonVariant;
  appearance?: ButtonAppearance;
  needsReason?: boolean;
  reasonField?: boolean;
  successMessage?: string;
  pendingMessage?: string;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, {});
  const [confirming, setConfirming] = useState(false);
  const awaitingConfirm = confirming && !state.ok;

  useEffect(() => {
    if (!state.ok) return;
    onSuccess?.();
    router.refresh();
  }, [state.ok, onSuccess, router]);

  return (
    <form
      action={formAction}
      className="workflow-form lifecycle-form"
      aria-busy={pending}
      onSubmit={(event) => {
        if (variant === "danger" && !awaitingConfirm) {
          event.preventDefault();
          setConfirming(true);
        }
      }}
    >
      <fieldset disabled={pending} className="contents">
        {reasonField && (needsReason || awaitingConfirm) ? (
          <label>
            <span className="label">{t(locale, "common.reason")}</span>
            <input
              className="field"
              name="reason"
              required={variant === "danger" || needsReason}
            />
          </label>
        ) : null}
        {awaitingConfirm ? (
          <p className="text-xs text-ink-soft">{t(locale, "common.confirmDestructive")}</p>
        ) : null}
        <Button
          type="submit"
          variant={variant}
          appearance={appearance}
          layout="full"
          loading={pending}
          loadingLabel={t(locale, "common.working")}
        >
          {awaitingConfirm ? t(locale, "common.confirm") : label}
        </Button>
      </fieldset>
      {actionFeedbackError(locale, state) ? (
        <FormErrors
          title={t(locale, "validation.formErrors")}
          messages={[actionFeedbackError(locale, state)!]}
        />
      ) : null}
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
                successMessage ?? t(locale, "toast.actionCompleted", { action: label }),
              )
            : undefined
        }
        pendingMessage={pendingMessage}
      />
    </form>
  );
}
