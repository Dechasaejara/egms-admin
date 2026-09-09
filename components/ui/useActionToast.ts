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
      const error = actionError(locale, state);
      let details = actionErrorDetails(locale, state);
      const help = uidErrorHelp(locale, state);
      if (help && !details.includes(help)) {
        details = [...details, help];
      }
      const success = actionSuccess(locale, state) ?? successMessage;
      if (error) {
        const toastMessage =
          details.length > 1
            ? `${error} (${t(locale, "validation.issueCount", { count: details.length })})`
            : details.length === 1
              ? `${error}: ${details[0]}`
              : error;
        show(toastMessage, "error");
      }
      else if (state.ok && success) show(success, "ok");
    }
    wasPending.current = pending;
  }, [pending, state, locale, successMessage, show]);
}
