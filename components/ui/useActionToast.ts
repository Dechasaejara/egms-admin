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
import { isUidPolicyRuleError } from "@/lib/validation/uid-policy";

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
      let details = actionErrorDetails(state);
      if (error && isUidPolicyRuleError(error) && !details.length) {
        details = [t(locale, "uid.invalidRuleHelp")];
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
