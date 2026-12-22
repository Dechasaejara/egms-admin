"use client";

import { useRouter } from "next/navigation";
import { transitionStampsAction } from "@/lib/actions/stamps";
import { lifecycleFormClass } from "@/components/ui/LifecycleAside";
import { Field } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";
import type { StampTransitionKind } from "@/features/workflows/workflow";

const LABELS: Record<StampTransitionKind, string> = {
  allocate: "inventory.allocate",
  deliver: "inventory.deliver",
  affix: "inventory.affix",
  activate: "inventory.activate",
  "in-market": "inventory.inMarket",
  cancel: "inventory.cancel",
  quarantine: "inventory.quarantine",
  "release-quarantine": "inventory.releaseQuarantine",
  recall: "inventory.recall",
  seize: "inventory.seize",
  destroy: "inventory.destroy",
  revoke: "inventory.revoke",
};

export function StampTransitionBulkForm({
  locale,
  kind,
  stampIds,
  onSuccess,
  variant = "primary",
  needsReason = false,
  className,
}: {
  locale: Locale;
  kind: StampTransitionKind;
  stampIds: string[];
  onSuccess?: () => void;
  variant?: "primary" | "ghost" | "danger";
  needsReason?: boolean;
  className?: string;
}) {
  const router = useRouter();

  if (!stampIds.length) return null;

  return (
    <MutationForm
      action={transitionStampsAction.bind(null, kind)}
      locale={locale}
      className={className ?? lifecycleFormClass}
      successMessage={t(locale, "inventory.transitionComplete")}
      onSuccess={() => {
        onSuccess?.();
        router.refresh();
      }}
    >
      {stampIds.map((id) => (
        <input key={id} type="hidden" name="stampId" value={id} />
      ))}
      {needsReason ? (
        <Field label={t(locale, "common.reason")}>
          <input className="field" name="reason" required />
        </Field>
      ) : null}
      <SubmitButton locale={locale} variant={variant}>
        {t(locale, LABELS[kind])}
      </SubmitButton>
    </MutationForm>
  );
}
