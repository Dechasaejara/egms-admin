import { notFound } from "next/navigation";
import { getComplianceRule } from "@/lib/api/compliance-rules-admin";
import { ComplianceRuleExpressionSummary } from "@/components/admin/ComplianceRuleExpressionSummary";
import { EditComplianceRuleForm } from "@/components/forms/ComplianceRuleForms";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireAdminPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ComplianceRuleDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const [{ code: rawCode }, { locale }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
    const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

    const code = decodeURIComponent(rawCode);
  const rule = await queryRecord((token) => getComplianceRule(token, code));
  if (!rule.ok) {
    if (rule.error.status === 404) notFound();
    return <PageFailure locale={locale} error={rule.error} />;
  }

  const item = rule.data;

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
                <DetailField label={t(locale, "admin.ruleCategory")} value={item.category} />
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
                  value={item.enabled !== false ? t(locale, "admin.enabled") : "—"}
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
