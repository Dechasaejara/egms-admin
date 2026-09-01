import { UidPreviewForm } from "@/components/forms/UidPreviewForm";
import { UidGenerateSection } from "@/components/uid/UidGeneratePanel";
import { UidPolicyActions } from "@/components/uid/UidPolicyActions";
import { UidPolicySummary } from "@/components/uid/UidPolicySummary";
import { UidWorkflowRail } from "@/components/uid/UidWorkflowRail";
import { PageSection } from "@/components/ui/PageSection";
import type { UidPolicy } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";
import {
  UID_PHASE_BODY,
  UID_PHASE_LABEL,
  uidCurrentPhase,
  uidPhaseIndex,
} from "@/lib/uid-policy";
import { normalizeStatus, uidPolicyActions } from "@/lib/workflow";

export function UidPolicyWizard({
  locale,
  policy,
  canCreate,
  canApprove,
  livePolicyId,
}: {
  locale: Locale;
  policy: UidPolicy;
  canCreate: boolean;
  canApprove: boolean;
  livePolicyId?: string;
}) {
  const phaseIndex = uidPhaseIndex(policy);
  const phase = uidCurrentPhase(policy);
  const status = normalizeStatus(policy.status);
  const isLive = Boolean(livePolicyId && policy.id === livePolicyId);
  const actions = uidPolicyActions(policy.status, policy.approvedAt);
  const showPreview = actions.preview;
  const showActions = status !== "RETIRED";

  return (
    <>
      {isLive && status === "ACTIVE" ? (
        <p className="uid-status-banner uid-status-banner-live">{t(locale, "uid.activeBanner")}</p>
      ) : null}
      {status === "RETIRED" ? (
        <p className="uid-status-banner">{t(locale, "uid.retiredNote")}</p>
      ) : null}
      {status === "PENDING_APPROVAL" && policy.approvedAt ? (
        <p className="uid-status-banner">{t(locale, "uid.approvedPendingNote")}</p>
      ) : null}

      <PageSection title={t(locale, "uid.workflowTitle")}>
        <UidWorkflowRail locale={locale} current={phaseIndex} />
        <div className="uid-phase-panel">
          <h3 className="uid-phase-title">{t(locale, UID_PHASE_LABEL[phase])}</h3>
          <p className="uid-phase-body">{t(locale, UID_PHASE_BODY[phase])}</p>
          {showActions ? (
            <UidPolicyActions
              locale={locale}
              policyId={policy.id}
              status={policy.status}
              approvedAt={policy.approvedAt}
              canCreate={canCreate}
              canApprove={canApprove}
            />
          ) : null}
        </div>
      </PageSection>

      {showPreview ? (
        <PageSection title={t(locale, "uid.preview")}>
          <p className="text-sm text-ink-soft">{t(locale, "uid.previewOptional")}</p>
          <UidPreviewForm policyId={policy.id} locale={locale} />
        </PageSection>
      ) : null}

      <PageSection title={t(locale, "uid.policyDefinition")}>
        <UidPolicySummary locale={locale} policy={policy} />
      </PageSection>

      {status === "ACTIVE" && canCreate ? (
        <UidGenerateSection
          locale={locale}
          defaultPolicyId={policy.id}
          canGenerate={canCreate}
        />
      ) : null}
    </>
  );
}
