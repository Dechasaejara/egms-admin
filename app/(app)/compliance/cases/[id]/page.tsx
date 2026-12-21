import Link from "next/link";
import {
  assignComplianceCaseAction,
  closeComplianceCaseAction,
  resolveComplianceCaseAction,
} from "@/lib/actions/compliance";
import { getComplianceCase } from "@/lib/api/compliance";
import { Field } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside, lifecycleFormClass } from "@/components/ui/LifecycleAside";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import {
  canEnforceCompliance,
  canInspectCompliance,
  canReadCompliance,
} from "@/lib/auth/permissions";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { complianceCaseActions } from "@/lib/workflow";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ComplianceCaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!canInspectCompliance(user) && !canReadCompliance(user)) {
    return <ForbiddenState locale={locale} />;
  }

    const complianceCase = await queryRecord((token) => getComplianceCase(token, id));
  if (!complianceCase.ok) {
    return <PageFailure locale={locale} error={complianceCase.error} />;
  }

  const item = complianceCase.data;
  const actions = complianceCaseActions(item.status);
  const canInspect = canInspectCompliance(user);
  const canEnforce = canEnforceCompliance(user);

  return (
    <>
      <PageHeader locale={locale} title={item.title ?? t(locale, "compliance.cases")} status={item.status} />

      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField
                label={t(locale, "common.status")}
                value={<StatusBadge status={item.status} locale={locale} />}
              />
              <DetailField label={t(locale, "common.title")} value={item.title} />
              <DetailField
                label={t(locale, "compliance.assignOfficer")}
                value={
                  item.assignedOfficerUserId ? (
                    <Link href={`/users/${item.assignedOfficerUserId}`} className="page-crumb-link font-mono">
                      {item.assignedOfficerUserId}
                    </Link>
                  ) : undefined
                }
                mono={!item.assignedOfficerUserId}
              />
              {item.alertId ? (
                <DetailField
                  label={t(locale, "compliance.alerts")}
                  value={
                    <Link href={`/compliance/alerts/${item.alertId}`} className="page-crumb-link">
                      {item.alertId.slice(0, 8)}
                    </Link>
                  }
                />
              ) : null}
              <DetailField label={t(locale, "compliance.resolution")} value={item.resolution} />
              <DetailField label={t(locale, "common.created")} value={formatDate(item.createdAt, locale)} />
              <DetailField label={t(locale, "common.updated")} value={formatDate(item.updatedAt, locale)} />
            </DetailFieldGrid>
          </DetailPanel>
        }
        aside={
          <LifecycleAside
            locale={locale}
            title={t(locale, "compliance.caseWorkflow")}
            description={t(locale, "common.lifecycleHint")}
          >
            {actions.assign && canInspect ? (
              <MutationForm
                action={assignComplianceCaseAction.bind(null, id)}
                locale={locale}
                className={lifecycleFormClass}
              >
                <Field label={t(locale, "compliance.assignOfficer")}>
                  <input className="field font-mono" name="officerUserId" required />
                </Field>
                <SubmitButton locale={locale}>{t(locale, "compliance.assign")}</SubmitButton>
              </MutationForm>
            ) : null}
            {actions.resolve && canInspect ? (
              <MutationForm
                action={resolveComplianceCaseAction.bind(null, id)}
                locale={locale}
                className={lifecycleFormClass}
              >
                <Field label={t(locale, "compliance.resolution")}>
                  <textarea className="field min-h-24" name="resolution" required />
                </Field>
                <SubmitButton locale={locale}>{t(locale, "compliance.resolve")}</SubmitButton>
              </MutationForm>
            ) : null}
            {actions.close && canEnforce ? (
              <WorkflowForm
                locale={locale}
                action={closeComplianceCaseAction.bind(null, id)}
                label={t(locale, "actions.close")}
                variant="danger"
                needsReason
              />
            ) : null}
          </LifecycleAside>
        }
      />
    </>
  );
}
