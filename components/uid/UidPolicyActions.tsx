import {
  activateUidAction,
  approveUidAction,
  retireUidAction,
  submitUidAction,
  validateUidAction,
} from "@/lib/actions/uid";
import type { ActionState } from "@/lib/actions/state";
import type { UidPolicy } from "@/lib/api/types";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { t, type Locale } from "@/lib/i18n";
import { uidCurrentStep } from "@/lib/uid-policy";
import { uidPolicyActions } from "@/lib/workflow";

type PrimaryAction = {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  labelKey: "actions.validate" | "actions.submit" | "actions.approve" | "actions.activate";
};

function primaryAction(
  policyId: string,
  status: string | undefined,
  canCreate: boolean,
  canApprove: boolean,
): PrimaryAction | null {
  const step = uidCurrentStep({ id: policyId, status } as UidPolicy);
  const actions = uidPolicyActions(status);

  if (canCreate && actions.validate && step === "validate") {
    return { action: validateUidAction.bind(null, policyId), labelKey: "actions.validate" };
  }
  if (canCreate && actions.submit && (step === "preview" || step === "submit")) {
    return { action: submitUidAction.bind(null, policyId), labelKey: "actions.submit" };
  }
  if (canApprove && actions.approve && step === "approve") {
    return { action: approveUidAction.bind(null, policyId), labelKey: "actions.approve" };
  }
  if (canApprove && actions.activate && step === "activate") {
    return { action: activateUidAction.bind(null, policyId), labelKey: "actions.activate" };
  }
  return null;
}

export function UidPolicyActions({
  locale,
  policyId,
  status,
  canCreate,
  canApprove,
}: {
  locale: Locale;
  policyId: string;
  status?: string;
  canCreate: boolean;
  canApprove: boolean;
}) {
  const actions = uidPolicyActions(status);
  const primary = primaryAction(policyId, status, canCreate, canApprove);

  return (
    <div className="uid-policy-actions">
      {primary ? (
        <WorkflowForm
          locale={locale}
          action={primary.action}
          label={t(locale, primary.labelKey)}
          variant="primary"
          pendingMessage={
            primary.labelKey === "actions.validate"
              ? t(locale, "uid.validating")
              : t(locale, "common.pleaseWait")
          }
          successMessage={
            primary.labelKey === "actions.validate"
              ? t(locale, "uid.validationPassed")
              : undefined
          }
        />
      ) : (
        <p className="text-sm text-ink-soft">{t(locale, "uid.noActionNeeded")}</p>
      )}
      {canApprove && actions.retire ? (
        <WorkflowForm
          locale={locale}
          action={retireUidAction.bind(null, policyId)}
          label={t(locale, "actions.retire")}
          variant="danger"
        />
      ) : null}
    </div>
  );
}
