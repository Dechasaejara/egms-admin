"use client";

import { useRouter } from "next/navigation";
import { StampTransitionBulkForm } from "@/components/stamps/StampTransitionForm";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { t, type Locale } from "@/lib/i18n";
import { legalStampTransitions, type StampTransitionKind } from "@/lib/workflow";

export function StampLifecyclePanel({
  locale,
  stampId,
  status,
  canManage,
  allowedKinds,
}: {
  locale: Locale;
  stampId: string;
  status?: string | null;
  canManage: boolean;
  allowedKinds?: StampTransitionKind[];
}) {
  const router = useRouter();

  if (!canManage) return null;

  const legal = legalStampTransitions(status).filter((kind) =>
    allowedKinds ? allowedKinds.includes(kind) : true,
  );
  const forward = legal.filter((kind) => kind !== "destroy" && kind !== "revoke");
  const control = legal.filter((kind) => kind === "destroy" || kind === "revoke");

  function onSuccess() {
    router.refresh();
  }

  return (
    <LifecycleAside
      locale={locale}
      title={t(locale, "inventory.lifecycle")}
      description={t(locale, "inventory.lifecycleHint")}
    >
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
    </LifecycleAside>
  );
}
