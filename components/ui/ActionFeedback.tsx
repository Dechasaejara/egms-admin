"use client";

import type { ActionState } from "@/lib/actions/state";
import { FormErrors } from "@/components/ui/FormErrors";
import { useActionToast } from "@/components/ui/useActionToast";
import { actionError, actionErrorDetails, t, type Locale } from "@/lib/i18n";
import { isUidPolicyRuleError } from "@/lib/validation/uid-policy";

export function ActionFeedback({
  locale,
  pending,
  state,
  successMessage,
}: {
  locale: Locale;
  pending: boolean;
  state: ActionState;
  successMessage?: string;
  pendingMessage?: string;
}) {
  useActionToast({ locale, pending, state, successMessage });
  const summary = actionError(locale, state);
  let details = actionErrorDetails(state);
  if (summary && isUidPolicyRuleError(summary) && !details.length) {
    details = [t(locale, "uid.invalidRuleHelp")];
  }
  if (!summary && !details.length) return null;
  return (
    <FormErrors
      locale={locale}
      title={summary}
      messages={
        details.length
          ? details
          : summary
            ? undefined
            : []
      }
    />
  );
}
