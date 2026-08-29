"use client";

import { useEffect, useRef } from "react";
import type { ActionState } from "@/lib/actions/state";
import { useToast } from "@/components/ui/Toast";
import { actionError, actionSuccess, type Locale } from "@/lib/i18n";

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
      const success = successMessage ?? actionSuccess(locale, state);
      if (error) show(error, "error");
      else if (state.ok && success) show(success, "ok");
    }
    wasPending.current = pending;
  }, [pending, state, locale, successMessage, show]);
}
