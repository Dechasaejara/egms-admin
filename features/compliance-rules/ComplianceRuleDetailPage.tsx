import "server-only";

import Link from "next/link";

import type { AuthUser, ComplianceRule } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { getComplianceRuleForFeature } from "@/features/compliance-rules/api";
import { ComplianceRuleExpressionSummary } from "@/features/compliance-rules/components/ComplianceRuleExpressionSummary";
import { EditComplianceRuleForm } from "@/features/compliance-rules/forms/ComplianceRuleForms";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailOverviewCard,
  DetailSummaryStrip,
} from "@dechasaejara/react";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { queryRecord, type FeatureResult } from "@/lib/query";

async function loadComplianceRuleDetailModel(
  actor: AuthUser,
  code: string,
): Promise<FeatureResult<ComplianceRule>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" };

  const rule = await queryRecord((token) =>
    getComplianceRuleForFeature(token, code),
  );
  if (!rule.ok) return { kind: "error", error: rule.error };
  return { kind: "ok", data: rule.data };
}

export async function ComplianceRuleDetailPage({
  locale,
  actor,
  code,
}: {
  locale: Locale;
  actor: AuthUser;
  code: string;
}) {
  const model = await loadComplianceRuleDetailModel(actor, code);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const item = model.data;
  const title = item.name ?? item.code;
  const enabledLabel =
    item.enabled !== false ? t(locale, "compliance.ruleEnabled") : "—";

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/compliance-rules"
        parentLabel={t(locale, "nav.complianceRules")}
        currentLabel={title}
        entityCode={item.code}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="shield"
        ariaLabel={t(locale, "common.entitySummary")}
        title={title}
        subtitle={t(locale, "compliance.rulesBody")}
        verified={item.enabled !== false}
        verifiedLabel={t(locale, "compliance.ruleEnabled")}
        meta={[
          {
            id: "code",
            label: t(locale, "common.code"),
            value: item.code,
            icon: "record",
            mono: true,
          },
          {
            id: "category",
            label: t(locale, "compliance.ruleCategory"),
            value: item.category,
            icon: "audit",
          },
          {
            id: "severity",
            label: t(locale, "verification.severity"),
            value: item.severity,
            icon: "shield",
          },
          {
            id: "enabled",
            label: t(locale, "compliance.ruleEnabled"),
            value: enabledLabel,
            icon: "check",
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
            tabId: "rule-overview",
          },
          {
            id: "category",
            label: t(locale, "compliance.ruleCategory"),
            value: item.category ?? "—",
            tone: "blue",
            icon: "audit",
            tabId: "rule-overview",
          },
        ]}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="rule-overview"
              title={t(locale, "detail.overview")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewCard
                title={t(locale, "compliance.rulesTitle")}
                description={t(locale, "compliance.rulesBody")}
                icon="shield"
              >
                <DetailFieldGrid>
                  <DetailField
                    icon="record"
                    label={t(locale, "common.code")}
                    value={item.code}
                    mono
                  />
                  <DetailField
                    icon="record"
                    label={t(locale, "common.name")}
                    value={item.name}
                  />
                  <DetailField
                    icon="audit"
                    label={t(locale, "compliance.ruleCategory")}
                    value={item.category}
                  />
                  <DetailField
                    icon="shield"
                    label={t(locale, "verification.severity")}
                    value={item.severity ? titleCase(item.severity) : undefined}
                  />
                  <DetailField
                    icon="check"
                    label={t(locale, "compliance.ruleEnabled")}
                    value={enabledLabel}
                  />
                </DetailFieldGrid>
              </DetailOverviewCard>
            </DetailPanel>

            <DetailPanel
              id="rule-expression"
              title={t(locale, "compliance.ruleExpression")}
              tabLabel={t(locale, "compliance.ruleExpression")}
              tabIcon="audit"
            >
              <ComplianceRuleExpressionSummary locale={locale} rule={item} />
            </DetailPanel>

            <DetailPanel
              id="rule-edit"
              title={t(locale, "common.update")}
              tabLabel={t(locale, "common.editEntity")}
              tabIcon="edit"
            >
              <EditComplianceRuleForm locale={locale} rule={item} />
            </DetailPanel>
          </>
        }
      />
    </>
  );
}
