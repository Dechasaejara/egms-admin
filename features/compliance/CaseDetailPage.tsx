import "server-only";

import Link from "next/link";
import type { AuthUser, ComplianceCase } from "@/lib/api/types";
import { closeComplianceCaseAction } from "@/lib/actions/compliance";
import { getComplianceCaseForFeature } from "@/features/compliance/api";
import { AssignComplianceCaseForm } from "@/features/compliance/forms/AssignComplianceCaseForm";
import { ResolveComplianceCaseForm } from "@/features/compliance/forms/ResolveComplianceCaseForm";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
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
import { t, type Locale } from "@/lib/i18n";
import { queryRecord, type FeatureResult } from "@/lib/query";
import { complianceCaseActions } from "@/lib/workflow";

async function loadCaseDetailModel(
  actor: AuthUser,
  id: string,
): Promise<FeatureResult<ComplianceCase>> {
  if (!canInspectCompliance(actor) && !canReadCompliance(actor)) {
    return { kind: "forbidden" };
  }

  const complianceCase = await queryRecord((token) =>
    getComplianceCaseForFeature(token, id),
  );
  if (!complianceCase.ok) return { kind: "error", error: complianceCase.error };
  return { kind: "ok", data: complianceCase.data };
}

export async function CaseDetailPage({
  locale,
  actor,
  caseId,
}: {
  locale: Locale;
  actor: AuthUser;
  caseId: string;
}) {
  const model = await loadCaseDetailModel(actor, caseId);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const item = model.data;
  const actions = complianceCaseActions(item.status);
  const canInspect = canInspectCompliance(actor);
  const canEnforce = canEnforceCompliance(actor);

  return (
    <>
      <PageHeader
        locale={locale}
        title={item.title ?? t(locale, "compliance.cases")}
        status={item.status}
      />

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
                    <Link
                      href={`/users/${item.assignedOfficerUserId}`}
                      className="page-crumb-link font-mono"
                    >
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
                    <Link
                      href={`/compliance/alerts/${item.alertId}`}
                      className="page-crumb-link"
                    >
                      {item.alertId.slice(0, 8)}
                    </Link>
                  }
                />
              ) : null}
              <DetailField
                label={t(locale, "compliance.resolution")}
                value={item.resolution}
              />
              <DetailField
                label={t(locale, "common.created")}
                value={formatDate(item.createdAt, locale)}
              />
              <DetailField
                label={t(locale, "common.updated")}
                value={formatDate(item.updatedAt, locale)}
              />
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
              <AssignComplianceCaseForm locale={locale} caseId={caseId} />
            ) : null}
            {actions.resolve && canInspect ? (
              <ResolveComplianceCaseForm locale={locale} caseId={caseId} />
            ) : null}
            {actions.close && canEnforce ? (
              <WorkflowForm
                locale={locale}
                action={closeComplianceCaseAction.bind(null, caseId)}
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
