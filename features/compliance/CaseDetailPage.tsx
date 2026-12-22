import "server-only";

import Link from "next/link";
import type { AuthUser, ComplianceCase } from "@/lib/api/types";
import { closeComplianceCaseAction } from "@/features/compliance/actions";
import { getComplianceCaseForFeature } from "@/features/compliance/api";
import { AssignComplianceCaseForm } from "@/features/compliance/forms/AssignComplianceCaseForm";
import { ResolveComplianceCaseForm } from "@/features/compliance/forms/ResolveComplianceCaseForm";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
  DetailSummaryStrip,
} from "@/components/ds-next";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import {
  canEnforceCompliance,
  canInspectCompliance,
  canReadCompliance,
} from "@/lib/auth/permissions";
import { formatDate, titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { queryRecord, type FeatureResult } from "@/lib/query";
import { complianceCaseActions } from "@/features/workflows/workflow";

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
  const title = item.title ?? t(locale, "compliance.cases");
  const entityCode = caseId.slice(0, 8);

  return (
    <>
      <DetailBreadcrumbBar
        backHref="/compliance/cases"
        parentLabel={t(locale, "nav.cases")}
        currentLabel={title}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="audit"
        ariaLabel={t(locale, "common.entitySummary")}
        title={title}
        subtitle={t(locale, "compliance.description")}
        status={item.status}
        meta={[
          {
            id: "officer",
            label: t(locale, "compliance.assignOfficer"),
            value: item.assignedOfficerUserId,
            icon: "facility",
            mono: true,
          },
          {
            id: "alert",
            label: t(locale, "compliance.alerts"),
            value: item.alertId ? item.alertId.slice(0, 8) : undefined,
            icon: "shield",
            mono: true,
          },
          {
            id: "created",
            label: t(locale, "common.created"),
            value: formatDate(item.createdAt, locale),
            icon: "calendar",
          },
          {
            id: "updated",
            label: t(locale, "common.updated"),
            value: formatDate(item.updatedAt, locale),
            icon: "refresh",
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "status",
            label: t(locale, "common.status"),
            value: item.status ? titleCase(item.status) : "—",
            tone: "primary",
            icon: "shield",
            tabId: "case-overview",
          },
          {
            id: "officer",
            label: t(locale, "compliance.assignOfficer"),
            value: item.assignedOfficerUserId ?? "—",
            tone: "blue",
            icon: "facility",
            tabId: "case-overview",
          },
        ]}
      />

      <DetailLayout
        main={
          <DetailPanel
            id="case-overview"
            title={t(locale, "detail.overview")}
            tabLabel={t(locale, "detail.overview")}
            tabIcon="overview"
          >
            <DetailOverviewSplit
              overview={
                <DetailOverviewCard
                  title={t(locale, "compliance.cases")}
                  description={t(locale, "compliance.description")}
                  icon="audit"
                >
                  <DetailFieldGrid>
                    <DetailField
                      icon="shield"
                      label={t(locale, "common.status")}
                      value={item.status ? titleCase(item.status) : undefined}
                    />
                    <DetailField
                      icon="record"
                      label={t(locale, "common.title")}
                      value={item.title}
                    />
                    <DetailField
                      icon="facility"
                      label={t(locale, "compliance.assignOfficer")}
                      value={
                        item.assignedOfficerUserId ? (
                          <Link
                            href={`/users/${item.assignedOfficerUserId}`}
                            className="ui-link font-mono"
                          >
                            {item.assignedOfficerUserId}
                          </Link>
                        ) : undefined
                      }
                      mono={!item.assignedOfficerUserId}
                    />
                    {item.alertId ? (
                      <DetailField
                        icon="shield"
                        label={t(locale, "compliance.alerts")}
                        value={
                          <Link
                            href={`/compliance/alerts/${item.alertId}`}
                            className="ui-link font-mono"
                          >
                            {item.alertId.slice(0, 8)}
                          </Link>
                        }
                      />
                    ) : null}
                    <DetailField
                      icon="check"
                      label={t(locale, "compliance.resolution")}
                      value={item.resolution}
                    />
                    <DetailField
                      icon="calendar"
                      label={t(locale, "common.created")}
                      value={formatDate(item.createdAt, locale)}
                    />
                    <DetailField
                      icon="refresh"
                      label={t(locale, "common.updated")}
                      value={formatDate(item.updatedAt, locale)}
                    />
                  </DetailFieldGrid>
                </DetailOverviewCard>
              }
              lifecycle={
                <DetailLifecyclePanel
                  locale={locale}
                  title={t(locale, "compliance.caseWorkflow")}
                  description={t(locale, "common.lifecycleHint")}
                  status={item.status}
                  statusMessage={
                    <>
                      {t(locale, "common.statusCurrently")}{" "}
                      <strong>{titleCase(item.status ?? "")}</strong>
                    </>
                  }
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
                </DetailLifecyclePanel>
              }
            />
          </DetailPanel>
        }
      />
    </>
  );
}