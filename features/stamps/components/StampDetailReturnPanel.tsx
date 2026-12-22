"use client";

import { useRouter } from "next/navigation";
import {
  approveStampReturnAction,
  cancelStampReturnAction,
  createStampReturnAction,
  receiveStampReturnAction,
  rejectStampReturnAction,
  verifyStampReturnAction,
} from "@/lib/actions/stamps";
import { StampReturnFields } from "@/features/stamps/forms/StampReturnFields";
import { DetailPanel } from "@/components/ui/DetailLayout";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import type { Facility } from "@/lib/api/types";
import { canApproveStamps, canOrderStamps } from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/api/types";
import { normalizeStatus } from "@/features/workflows/workflow";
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

export function StampReturnWorkflowPanel({
  locale,
  user,
  returnId,
  returnStatus,
}: {
  locale: Locale;
  user: AuthUser;
  returnId: string;
  returnStatus?: string;
}) {
  const status = normalizeStatus(returnStatus);
  const canApprove = canApproveStamps(user);
  const canCancel = canOrderStamps(user);

  if (status === "REQUESTED" && canCancel) {
    return (
      <DetailPanel title={t(locale, "inventory.returnTitle")} tone="aside">
        <WorkflowForm
          locale={locale}
          action={cancelStampReturnAction.bind(null, returnId)}
          label={t(locale, "common.cancel")}
          reasonField={false}
        />
      </DetailPanel>
    );
  }

  if (!canApprove) return null;

  if (status === "REQUESTED") {
    return (
      <DetailPanel title={t(locale, "common.approveReturn")} tone="aside">
        <div className="grid gap-3">
          <WorkflowForm
            locale={locale}
            action={approveStampReturnAction.bind(null, returnId)}
            label={t(locale, "common.approveReturn")}
            reasonField={false}
          />
          <WorkflowForm
            locale={locale}
            action={rejectStampReturnAction.bind(null, returnId)}
            label={t(locale, "common.reject")}
            needsReason
            variant="danger"
          />
        </div>
      </DetailPanel>
    );
  }

  if (status === "APPROVED") {
    return (
      <DetailPanel title={t(locale, "inventory.receiveReturn")} tone="aside">
        <WorkflowForm
          locale={locale}
          action={receiveStampReturnAction.bind(null, returnId)}
          label={t(locale, "inventory.receiveReturn")}
          reasonField={false}
        />
      </DetailPanel>
    );
  }

  if (status === "RECEIVED") {
    return (
      <DetailPanel title={t(locale, "inventory.verifyReturn")} tone="aside">
        <WorkflowForm
          locale={locale}
          action={verifyStampReturnAction.bind(null, returnId)}
          label={t(locale, "inventory.verifyReturn")}
          reasonField={false}
        />
      </DetailPanel>
    );
  }

  return null;
}

/** @deprecated Use StampReturnWorkflowPanel */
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
        reasonField={false}
      />
    </DetailPanel>
  );
}
