import "server-only";

import Link from "next/link";
import type { AuthUser, ComplianceAlert } from "@/lib/api/types";
import {
  acknowledgeComplianceAlertAction,
  escalateComplianceAlertAction,
} from "@/features/compliance/actions";
import { getComplianceAlertForFeature } from "@/features/compliance/api";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
  DetailSummaryStrip,
} from "@dechasaejara/react";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { canInspectCompliance, canReadCompliance } from "@/lib/auth/permissions";
import { formatDate, titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { queryRecord, type FeatureResult } from "@/lib/query";
import { complianceAlertActions } from "@/features/workflows/workflow";

async function loadAlertDetailModel(
  actor: AuthUser,
  id: string,
): Promise<FeatureResult<ComplianceAlert>> {
  if (!canReadCompliance(actor)) return { kind: "forbidden" };

  const alert = await queryRecord((token) =>
    getComplianceAlertForFeature(token, id),
  );
  if (!alert.ok) return { kind: "error", error: alert.error };
  return { kind: "ok", data: alert.data };
}

export async function AlertDetailPage({
  locale,
  actor,
  alertId,
}: {
  locale: Locale;
  actor: AuthUser;
  alertId: string;
}) {
  const model = await loadAlertDetailModel(actor, alertId);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const item = model.data;
  const actions = complianceAlertActions(item.status);
  const canInspect = canInspectCompliance(actor);
  const title = item.title ?? t(locale, "compliance.alerts");
  const entityCode = alertId.slice(0, 8);

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/compliance/alerts"
        parentLabel={t(locale, "nav.alerts")}
        currentLabel={title}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="shield"
        ariaLabel={t(locale, "common.entitySummary")}
        title={title}
        subtitle={item.message}
        status={item.status}
        meta={[
          {
            id: "severity",
            label: t(locale, "verification.severity"),
            value: item.severity,
            icon: "audit",
          },
          {
            id: "rule",
            label: t(locale, "compliance.ruleCode"),
            value: item.ruleCode,
            icon: "record",
            mono: true,
          },
          {
            id: "created",
            label: t(locale, "common.created"),
            value: formatDate(item.createdAt, locale),
            icon: "calendar",
          },
          {
            id: "case",
            label: t(locale, "compliance.cases"),
            value: item.caseId ? item.caseId.slice(0, 8) : undefined,
            icon: "audit",
            mono: true,
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "severity",
            label: t(locale, "verification.severity"),
            value: item.severity ?? "—",
            tone: "primary",
            icon: "shield",
            tabId: "alert-overview",
          },
          {
            id: "rule",
            label: t(locale, "compliance.ruleCode"),
            value: item.ruleCode ?? "—",
            tone: "blue",
            icon: "record",
            tabId: "alert-overview",
          },
        ]}
      />

      <DetailLayout
        main={
          <DetailPanel
            id="alert-overview"
            title={t(locale, "detail.overview")}
            tabLabel={t(locale, "detail.overview")}
            tabIcon="overview"
          >
            <DetailOverviewSplit
              overview={
                <DetailOverviewCard
                  title={t(locale, "compliance.alerts")}
                  description={t(locale, "compliance.description")}
                  icon="shield"
                >
                  <DetailFieldGrid>
                    <DetailField
                      icon="shield"
                      label={t(locale, "common.status")}
                      value={item.status ? titleCase(item.status) : undefined}
                    />
                    <DetailField
                      icon="audit"
                      label={t(locale, "verification.severity")}
                      value={item.severity}
                    />
                    <DetailField
                      icon="record"
                      label={t(locale, "common.title")}
                      value={item.title}
                    />
                    <DetailField
                      icon="audit"
                      label={t(locale, "common.message")}
                      value={item.message}
                    />
                    <DetailField
                      icon="record"
                      label={t(locale, "compliance.ruleCode")}
                      value={item.ruleCode}
                      mono
                    />
                    {item.stampId ? (
                      <DetailField
                        icon="stamp"
                        label={t(locale, "inventory.stampUid")}
                        value={
                          <Link
                            href={`/inventory/${item.stampId}`}
                            className="ui-link font-mono"
                          >
                            {item.stampId.slice(0, 8)}
                          </Link>
                        }
                      />
                    ) : null}
                    {item.caseId ? (
                      <DetailField
                        icon="audit"
                        label={t(locale, "compliance.cases")}
                        value={
                          <Link
                            href={`/compliance/cases/${item.caseId}`}
                            className="ui-link font-mono"
                          >
                            {item.caseId.slice(0, 8)}
                          </Link>
                        }
                      />
                    ) : null}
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
                  title={t(locale, "compliance.alertWorkflow")}
                  description={t(locale, "common.lifecycleHint")}
                  status={item.status}
                  statusMessage={
                    <>
                      {t(locale, "common.statusCurrently")}{" "}
                      <strong>{titleCase(item.status ?? "")}</strong>
                    </>
                  }
                >
                  {canInspect && actions.acknowledge ? (
                    <WorkflowForm
                      locale={locale}
                      action={acknowledgeComplianceAlertAction.bind(null, alertId)}
                      label={t(locale, "compliance.acknowledge")}
                    />
                  ) : null}
                  {canInspect && actions.escalate ? (
                    <WorkflowForm
                      locale={locale}
                      action={escalateComplianceAlertAction.bind(null, alertId)}
                      label={t(locale, "compliance.escalate")}
                      variant="danger"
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