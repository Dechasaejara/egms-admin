"use client";

import { useEffect, useRef } from "react";
import type { ActionState } from "@/lib/actions/state";
import { useToast } from "@/components/ui/Toast";
import {
  actionError,
  actionErrorDetails,
  actionSuccess,
  t,
  type Locale,
} from "@/lib/i18n";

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

export function actionFeedbackError(
  locale: Locale,
  state: ActionState,
): string | undefined {
  const error = actionError(locale, state);
  if (!error) return undefined;
  let details = actionErrorDetails(locale, state);
  const help = uidErrorHelp(locale, state);
  if (help && !details.includes(help)) {
    details = [...details, help];
  }
  if (details.length > 1) {
    return `${error} (${t(locale, "validation.issueCount", { count: details.length })})`;
  }
  if (details.length === 1) return `${error}: ${details[0]}`;
  return error;
}

export function actionFeedbackSuccess(
  locale: Locale,
  state: ActionState,
  successMessage?: string,
): string | undefined {
  return actionSuccess(locale, state) ?? successMessage;
}

export function useActionToast({
  locale,
  pending,
  state,
  successMessage,
}: {
  locale: Locale;
  pending: boolean;
  state: ActionState;
  successMessage?: string;
}) {
  const { show } = useToast();
  const wasPending = useRef(false);

  useEffect(() => {
    if (wasPending.current && !pending) {
      const error = actionFeedbackError(locale, state);
      const success = actionFeedbackSuccess(locale, state, successMessage);
      if (error) show(error, "error");
      else if (state.ok && success) show(success, "ok");
    }
    wasPending.current = pending;
  }, [pending, state, locale, successMessage, show]);
}
