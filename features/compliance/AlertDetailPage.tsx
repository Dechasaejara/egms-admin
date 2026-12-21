import "server-only";

import Link from "next/link";
import type { AuthUser, ComplianceAlert } from "@/lib/api/types";
import {
  acknowledgeComplianceAlertAction,
  escalateComplianceAlertAction,
} from "@/lib/actions/compliance";
import { getComplianceAlertForFeature } from "@/features/compliance/api";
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
import { canInspectCompliance, canReadCompliance } from "@/lib/auth/permissions";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { queryRecord, type FeatureResult } from "@/lib/query";
import { complianceAlertActions } from "@/lib/workflow";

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
              <DetailField
                label={t(locale, "common.status")}
                value={<StatusBadge status={item.status} locale={locale} />}
              />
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
              <DetailField
                label={t(locale, "compliance.ruleCode")}
                value={item.ruleCode}
                mono
              />
              {item.stampId ? (
                <DetailField
                  label={t(locale, "inventory.stampUid")}
                  value={
                    <Link
                      href={`/inventory/${item.stampId}`}
                      className="page-crumb-link font-mono"
                    >
                      {item.stampId.slice(0, 8)}
                    </Link>
                  }
                />
              ) : null}
              {item.caseId ? (
                <DetailField
                  label={t(locale, "compliance.cases")}
                  value={
                    <Link
                      href={`/compliance/cases/${item.caseId}`}
                      className="page-crumb-link"
                    >
                      {item.caseId.slice(0, 8)}
                    </Link>
                  }
                />
              ) : null}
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
            title={t(locale, "compliance.alertWorkflow")}
            description={t(locale, "common.lifecycleHint")}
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
          </LifecycleAside>
        }
      />
    </>
  );
}
