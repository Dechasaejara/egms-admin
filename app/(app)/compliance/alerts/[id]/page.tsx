import Link from "next/link";
import {
  acknowledgeComplianceAlertAction,
  escalateComplianceAlertAction,
} from "@/lib/actions/compliance";
import { getComplianceAlert } from "@/lib/api/compliance";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside, lifecycleFormClass } from "@/components/ui/LifecycleAside";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { canInspectCompliance, canReadCompliance } from "@/lib/auth/permissions";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { complianceAlertActions } from "@/lib/workflow";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ComplianceAlertDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!canReadCompliance(user)) {
    return <ForbiddenState locale={locale} />;
  }

    const alert = await queryRecord((token) => getComplianceAlert(token, id));
  if (!alert.ok) {
    return <PageFailure locale={locale} error={alert.error} />;
  }

  const item = alert.data;
  const actions = complianceAlertActions(item.status);
  const canInspect = canInspectCompliance(user);

  return (
    <>
      <PageHeader
        locale={locale}
        title={item.title ?? t(locale, "compliance.alerts")}
        status={item.status}
      />

      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField label={t(locale, "common.status")} value={<StatusBadge status={item.status} locale={locale} />} />
              <DetailField
                label={t(locale, "verification.severity")}
                value={
                  item.severity ? (
                    <StatusBadge status={item.severity} locale={locale} />
                  ) : undefined
                }
              />
              <DetailField label={t(locale, "common.title")} value={item.title} />
              <DetailField label={t(locale, "common.message")} value={item.message} />
              <DetailField label={t(locale, "compliance.ruleCode")} value={item.ruleCode} mono />
              {item.stampId ? (
                <DetailField
                  label={t(locale, "inventory.stampUid")}
                  value={
                    <Link href={`/inventory/${item.stampId}`} className="page-crumb-link font-mono">
                      {item.stampId.slice(0, 8)}
                    </Link>
                  }
                />
              ) : null}
              {item.caseId ? (
                <DetailField
                  label={t(locale, "compliance.cases")}
                  value={
                    <Link href={`/compliance/cases/${item.caseId}`} className="page-crumb-link">
                      {item.caseId.slice(0, 8)}
                    </Link>
                  }
                />
              ) : null}
              <DetailField label={t(locale, "common.created")} value={formatDate(item.createdAt, locale)} />
              <DetailField label={t(locale, "common.updated")} value={formatDate(item.updatedAt, locale)} />
            </DetailFieldGrid>
          </DetailPanel>
        }
        aside={
          <LifecycleAside
            locale={locale}
            title={t(locale, "compliance.alertWorkflow")}
            description={t(locale, "common.lifecycleHint")}
          >
            {canInspect && actions.acknowledge ? (
              <WorkflowForm
                locale={locale}
                action={acknowledgeComplianceAlertAction.bind(null, id)}
                label={t(locale, "compliance.acknowledge")}
              />
            ) : null}
            {canInspect && actions.escalate ? (
              <WorkflowForm
                locale={locale}
                action={escalateComplianceAlertAction.bind(null, id)}
                label={t(locale, "compliance.escalate")}
                variant="danger"
              />
            ) : null}
          </LifecycleAside>
        }
      />
    </>
  );
}
