"use client";

import type { ActionState } from "@/lib/actions/state";
import { FormErrors } from "@/components/ui/FormErrors";
import { useActionToast } from "@/components/ui/useActionToast";
import { actionError, actionErrorDetails, t, type Locale } from "@/lib/i18n";

function uidErrorHelp(locale: Locale, state: ActionState): string | undefined {
  switch (state.errorCode) {
    case "INVALID_UID_POLICY":
      return t(locale, "uid.invalidRuleHelp");
    case "UID_REUSE_CONFLICT":
      return state.errorMeta?.suggestedAction
        ? undefined
        : t(locale, "uid.reuseConflictHelp");
    case "UID_SEQUENCE_OVERFLOW":
      return t(locale, "uid.sequenceOverflowHelp");
    default:
      return undefined;
  }
}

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
  let details = actionErrorDetails(locale, state);
  const help = uidErrorHelp(locale, state);
  if (help && !details.includes(help)) {
    details = [...details, help];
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
