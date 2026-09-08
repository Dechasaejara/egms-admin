"use client";

import { useRouter } from "next/navigation";
import { approveStampReturnAction, createStampReturnAction } from "@/lib/actions/stamps";
import { StampReturnFields } from "@/components/forms/StampReturnFields";
import { DetailPanel } from "@/components/ui/DetailLayout";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import type { Facility } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";

export function StampReturnRequestPanel({
  locale,
  stampId,
  organizationId,
  facilities,
}: {
  locale: Locale;
  stampId: string;
  organizationId: string;
  facilities: Facility[];
}) {
  const router = useRouter();

  return (
    <DetailPanel
      title={t(locale, "inventory.returnTitle")}
      tone="aside"
    >
      <MutationForm
        action={createStampReturnAction}
        locale={locale}
        className="grid gap-4"
        onSuccess={() => router.refresh()}
      >
        <StampReturnFields
          locale={locale}
          stampId={stampId}
          organizationId={organizationId}
          facilities={facilities}
        />
        <SubmitButton locale={locale} variant="ghost" className="w-full sm:w-fit">
          {t(locale, "common.create")}
        </SubmitButton>
      </MutationForm>
    </DetailPanel>
  );
}

export function StampReturnApprovePanel({
  locale,
  returnId,
}: {
  locale: Locale;
  returnId: string;
}) {
  return (
    <DetailPanel
      title={t(locale, "common.approveReturn")}
      tone="aside"
    >
      <WorkflowForm
        locale={locale}
        action={approveStampReturnAction.bind(null, returnId)}
        label={t(locale, "common.approveReturn")}
        needsReason
      />
    </DetailPanel>
  );
}
