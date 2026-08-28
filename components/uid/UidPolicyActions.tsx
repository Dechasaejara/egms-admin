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
  return (
    <div className="flex flex-wrap gap-3">
      {canCreate && actions.validate ? (
        <WorkflowForm
          locale={locale}
          action={validateUidAction.bind(null, policyId)}
          label={t(locale, "actions.validate")}
          variant="ghost"
        />
      ) : null}
      {canCreate && actions.submit ? (
        <WorkflowForm
          locale={locale}
          action={submitUidAction.bind(null, policyId)}
          label={t(locale, "actions.submit")}
          variant="ghost"
        />
      ) : null}
      {canApprove && actions.approve ? (
        <WorkflowForm
          locale={locale}
          action={approveUidAction.bind(null, policyId)}
          label={t(locale, "actions.approve")}
        />
      ) : null}
      {canApprove && actions.activate ? (
        <div className="space-y-2">
          <p className="max-w-sm text-xs text-ink-soft">
            {t(locale, "stamps.activateWarning")}
          </p>
          <WorkflowForm
            locale={locale}
            action={activateUidAction.bind(null, policyId)}
            label={t(locale, "actions.activate")}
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
    </div>
  );
}
