"use client";

import type { ActionState } from "@/lib/actions/state";
import { useActionToast } from "@/components/ui/useActionToast";
import type { Locale } from "@/lib/i18n";

/** Mutation / workflow feedback — errors and success via toast only (no inline form-errors blocks). */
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
  return null;
}
