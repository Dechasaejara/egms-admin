"use client";

import { useRouter } from "next/navigation";
import { StampTransitionBulkForm } from "@/features/stamps/components/StampTransitionForm";
import { t, type Locale } from "@/lib/i18n";
import {
  isControlStampTransition,
  normalizeStatus,
  visibleStampTransitions,
  type StampTransitionKind,
} from "@/features/workflows/workflow";

export function StampLifecyclePanel({
  locale,
  stampId,
  status,
  canManage,
  canApprove = false,
  canOrder = false,
  allowedKinds,
}: {
  locale: Locale;
  stampId: string;
  status?: string | null;
  canManage: boolean;
  canApprove?: boolean;
  canOrder?: boolean;
  allowedKinds?: StampTransitionKind[];
}) {
  const router = useRouter();
  const legal = visibleStampTransitions(status, {
    canManage,
    canApprove,
    canOrder,
  }).filter((kind) => (allowedKinds ? allowedKinds.includes(kind) : true));

  if (!legal.length) {
    if (normalizeStatus(status) === "PULLED") {
      return (
        <p className="text-sm text-ink-soft">{t(locale, "inventory.pulledAsideEmpty")}</p>
      );
    }
    return (
      <p className="text-sm text-ink-soft">{t(locale, "inventory.noTransitions")}</p>
    );
  }

  const forward = legal.filter((kind) => !isControlStampTransition(kind));
  const control = legal.filter((kind) => isControlStampTransition(kind));

  function onSuccess() {
    router.refresh();
  }

  return (
    <>
      {forward.map((kind) => (
        <StampTransitionBulkForm
          key={kind}
          locale={locale}
          kind={kind}
          stampIds={[stampId]}
          onSuccess={onSuccess}
        />
      ))}
      {control.map((kind) => (
        <StampTransitionBulkForm
          key={kind}
          locale={locale}
          kind={kind}
          stampIds={[stampId]}
          onSuccess={onSuccess}
          variant="danger"
          needsReason
        />
      ))}
    </>
  );
}
