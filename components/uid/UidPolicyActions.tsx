import {
  activateUidAction,
  approveUidAction,
  retireUidAction,
  submitUidAction,
  validateUidAction,
} from "@/lib/actions/uid";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { t, type Locale } from "@/lib/i18n";
import { uidPolicyActions } from "@/lib/workflow";

export function UidPolicyActions({
  locale,
  policyId,
  status,
  approvedAt,
  canCreate,
  canApprove,
}: {
  locale: Locale;
  policyId: string;
  status?: string;
  approvedAt?: string;
  canCreate: boolean;
  canApprove: boolean;
}) {
  const actions = uidPolicyActions(status, approvedAt);
  const hasWorkflowAction =
    (canCreate && (actions.validate || actions.submit)) ||
    (canApprove && (actions.approve || actions.activate || actions.retire));

  return (
    <div className="uid-policy-actions flex flex-wrap items-start gap-3">
      {canCreate && actions.validate ? (
        <WorkflowForm
          locale={locale}
          action={validateUidAction.bind(null, policyId)}
          label={t(locale, "actions.validate")}
          variant="primary"
          pendingMessage={t(locale, "uid.validating")}
          successMessage={t(locale, "uid.validationPassed")}
        />
      ) : null}
      {canCreate && actions.submit ? (
        <WorkflowForm
          locale={locale}
          action={submitUidAction.bind(null, policyId)}
          label={t(locale, "actions.submit")}
          variant={actions.validate ? "ghost" : "primary"}
        />
      ) : null}
      {canApprove && actions.approve ? (
        <WorkflowForm
          locale={locale}
          action={approveUidAction.bind(null, policyId)}
          label={t(locale, "actions.approve")}
          variant="primary"
        />
      ) : null}
      {canApprove && actions.activate ? (
        <div className="uid-policy-activate w-full space-y-2 sm:max-w-xs">
          <p className="text-sm text-ink-soft">{t(locale, "uid.activateNote")}</p>
          <WorkflowForm
            locale={locale}
            action={activateUidAction.bind(null, policyId)}
            label={t(locale, "actions.activate")}
            variant="primary"
          />
        </div>
      ) : null}
      {canApprove && actions.retire ? (
        <WorkflowForm
          locale={locale}
          action={retireUidAction.bind(null, policyId)}
          label={t(locale, "actions.retire")}
          variant="danger"
        />
      ) : null}
      {!hasWorkflowAction ? (
        <p className="text-sm text-ink-soft">{t(locale, "uid.noActionNeeded")}</p>
      ) : null}
    </div>
  );
}
