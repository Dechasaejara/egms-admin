import "server-only";

import type { AuthUser, ComplianceRule } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { getComplianceRuleForFeature } from "@/features/compliance-rules/api";
import { ComplianceRuleExpressionSummary } from "@/features/compliance-rules/components/ComplianceRuleExpressionSummary";
import { EditComplianceRuleForm } from "@/features/compliance-rules/forms/ComplianceRuleForms";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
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

  return (
    <>
      <PageHeader locale={locale} title={item.name ?? item.code} />

      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <DetailFieldGrid>
                <DetailField label={t(locale, "common.code")} value={item.code} mono />
                <DetailField label={t(locale, "common.name")} value={item.name} />
                <DetailField
                  label={t(locale, "admin.ruleCategory")}
                  value={item.category}
                />
                <DetailField
                  label={t(locale, "verification.severity")}
                  value={
                    item.severity ? (
                      <StatusBadge status={item.severity} locale={locale} />
                    ) : undefined
                  }
                />
                <DetailField
                  label={t(locale, "admin.enabled")}
                  value={
                    item.enabled !== false ? t(locale, "admin.enabled") : "—"
                  }
                />
              </DetailFieldGrid>
            </DetailPanel>
            <DetailPanel title={t(locale, "admin.ruleExpression")}>
              <ComplianceRuleExpressionSummary locale={locale} rule={item} />
            </DetailPanel>
          </>
        }
        aside={
          <DetailPanel title={t(locale, "common.update")} tone="aside">
            <EditComplianceRuleForm locale={locale} rule={item} />
          </DetailPanel>
        }
      />
    </>
  );
}
