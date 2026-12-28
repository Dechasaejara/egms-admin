"use client";

import { useActionState } from "react";
import { retryUidBatchAction } from "@/lib/actions/uid";
import type { ActionState } from "@/lib/actions/state";
import { ActionFeedback } from "@dechasaejara/react";
import { SubmitButton } from "@/components/ui/MutationForm";
import {
  actionFeedbackError,
  actionFeedbackSuccess,
} from "@/components/ui/useActionToast";
import { t, type Locale } from "@/lib/i18n";

export function UidBatchRetryForm({
  locale,
  uidBatchId,
}: {
  locale: Locale;
  uidBatchId: string;
}) {
  const retryAction = retryUidBatchAction.bind(null, uidBatchId);
  const [state, formAction, pending] = useActionState(retryAction, {} as ActionState);

  return (
    <form action={formAction} className="stack-rows gap-3" aria-busy={pending}>
      <p className="text-sm text-ink-soft">{t(locale, "uid.retryGenerationHint")}</p>
      <SubmitButton locale={locale} layout="full" variant="secondary" disabled={pending}>
        {t(locale, "uid.retryGeneration")}
      </SubmitButton>
      <ActionFeedback
        locale={locale}
        pending={pending}
        state={{
          ok: state.ok,
          error: actionFeedbackError(locale, state),
        }}
        successMessage={actionFeedbackSuccess(locale, state)}
      />
    </form>
  );
}