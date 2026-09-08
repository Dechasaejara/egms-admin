import { listComplianceRules } from "@/lib/api/compliance-rules-admin";
import {
  CreateComplianceRuleForm,
  EditComplianceRuleForm,
} from "@/components/forms/ComplianceRuleForms";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireAdminPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function ComplianceRulesPage() {
  const locale = await getLocale();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const rules = await query((token) => listComplianceRules(token));
  if (!rules.ok) {
    return <PageFailure locale={locale} error={rules.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "admin.complianceRulesTitle")}
        description={t(locale, "admin.complianceRulesBody")}
      />
      <div className="detail-list-shell">
        <DataGrid
          locale={locale}
          features={{ filters: true }}
          exportFilename="egms-compliance-rules"
          viewHref="/compliance-rules/{id}"
          create={{
            label: t(locale, "common.add"),
            title: t(locale, "admin.complianceRulesTitle"),
            description: t(locale, "admin.complianceRulesBody"),
            form: <CreateComplianceRuleForm locale={locale} modal />,
          }}
          edit={{
            title: t(locale, "common.update"),
            description: t(locale, "admin.complianceRulesBody"),
            forms: Object.fromEntries(
              rules.data.map((rule) => [
                rule.code,
                <EditComplianceRuleForm key={rule.code} locale={locale} rule={rule} modal />,
              ]),
            ),
          }}
          rowIds={rules.data.map((rule) => rule.code)}
          columns={[
            t(locale, "common.code"),
            t(locale, "common.name"),
            t(locale, "admin.ruleCategory"),
            t(locale, "verification.severity"),
            t(locale, "admin.enabled"),
          ]}
          empty={t(locale, "admin.emptyComplianceRules")}
          rows={rules.data.map((rule) => [
            <span key={`${rule.code}-c`} className="font-mono">
              {rule.code}
            </span>,
            rule.name ?? "—",
            rule.category ?? "—",
            rule.severity ? (
              <StatusBadge key={`${rule.code}-s`} status={rule.severity} locale={locale} />
            ) : (
              "—"
            ),
            rule.enabled !== false ? t(locale, "admin.enabled") : "—",
          ])}
          searchValues={rules.data.map((rule) =>
            [rule.code, rule.name, rule.category, rule.severity].filter(Boolean).join(" "),
          )}
        />
      </div>
    </>
  );
}
