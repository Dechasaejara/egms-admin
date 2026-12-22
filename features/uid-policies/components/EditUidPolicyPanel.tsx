import { UidPreviewForm } from "@/features/uid-policies/forms/UidPreviewForm";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { UidPolicyActions } from "@/features/uid-policies/components/UidPolicyActions";
import { UidPolicySummary } from "@/features/uid-policies/components/UidPolicySummary";
import type { UidPolicy } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";
import { normalizeStatus, uidPolicyActions } from "@/features/workflows/workflow";

export function EditUidPolicyPanel({
  locale,
  policy,
  canCreate,
  canApprove,
}: {
  locale: Locale;
  policy: UidPolicy;
  canCreate: boolean;
  canApprove: boolean;
}) {
  const status = normalizeStatus(policy.status);
  const actions = uidPolicyActions(policy.status, policy.approvedAt);
  const showPreview = actions.preview;
  const showActions = status !== "RETIRED";

  return (
    <div className="grid gap-5">
      <UidPolicySummary locale={locale} policy={policy} />
      {showActions ? (
        <LifecycleAside
          locale={locale}
          title={t(locale, "uid.workflowTitle")}
          description={t(locale, "common.lifecycleHint")}
        >
          <UidPolicyActions
            locale={locale}
            policyId={policy.id}
            status={policy.status}
            approvedAt={policy.approvedAt}
            canCreate={canCreate}
            canApprove={canApprove}
          />
        </LifecycleAside>
      ) : (
        <LifecycleAside
          locale={locale}
          title={t(locale, "uid.workflowTitle")}
          description={t(locale, "common.lifecycleHint")}
        />
      )}
      {showPreview ? (
        <div className="space-y-3">
          <div>
            <p className="label">{t(locale, "uid.preview")}</p>
            <p className="text-sm text-ink-soft">{t(locale, "uid.previewOptional")}</p>
          </div>
          <UidPreviewForm policyId={policy.id} locale={locale} />
        </div>
      ) : null}
    </div>
  );
}
