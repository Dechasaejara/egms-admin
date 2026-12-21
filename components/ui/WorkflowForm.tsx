"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { ActionState } from "@/lib/actions/state";
import { ActionFeedback } from "@/components/ui/ActionFeedback";
import { Button, type ButtonAppearance, type ButtonVariant } from "@/components/ui/Button";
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

  useEffect(() => {
    if (state.ok) {
      setConfirming(false);
      onSuccess?.();
      router.refresh();
    }
  }, [state.ok, onSuccess, router]);

  return (
    <form
      action={formAction}
      className="workflow-form lifecycle-form"
      aria-busy={pending}
      onSubmit={(event) => {
        if (variant === "danger" && !confirming) {
          event.preventDefault();
          setConfirming(true);
        }
      }}
    >
      <fieldset disabled={pending} className="contents">
        {reasonField && (needsReason || confirming) ? (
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
          appearance={appearance}
          layout="full"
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
        successMessage={
          successMessage ?? t(locale, "toast.actionCompleted", { action: label })
        }
        pendingMessage={pendingMessage}
      />
    </form>
  );
}
