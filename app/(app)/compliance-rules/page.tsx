import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { listComplianceRules } from "@/lib/api/compliance-rules-admin";
import {
  CreateComplianceRuleForm,
  EditComplianceRuleForm,
} from "@/components/forms/ComplianceRuleForms";
import { ButtonLink } from "@/components/ui/Button";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireAdminPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { complianceRuleGridSummary } from "@/lib/stamp-grid";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

const RULE_CATEGORIES = ["VERIFICATION", "LICENSING", "STAMPS", "GENERAL"] as const;

function isRuleCategory(value: string | undefined) {
  return RULE_CATEGORIES.includes(value as (typeof RULE_CATEGORIES)[number]);
}

export default async function ComplianceRulesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const [params, { locale }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
    const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const { category: rawCategory } = params;
  const category = isRuleCategory(rawCategory) ? rawCategory : undefined;

  const rules = await query((token) =>
    listComplianceRules(token, category ? { category } : {}),
  );
  if (!rules.ok) {
    return <PageFailure locale={locale} error={rules.error} />;
  }

  const rows = rules.data;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "admin.complianceRulesTitle")}
        description={t(locale, "admin.complianceRulesBody")}
        actions={
          <div className="flex flex-wrap gap-2">
            <ButtonLink
              href="/compliance-rules"
              variant={category ? "secondary" : "primary"}
              size="sm"
            >
              {t(locale, "common.all")}
            </ButtonLink>
            {RULE_CATEGORIES.map((item) => (
              <ButtonLink
                key={item}
                href={`/compliance-rules?category=${item}`}
                variant={category === item ? "primary" : "secondary"}
                size="sm"
              >
                {item}
              </ButtonLink>
            ))}
          </div>
        }
      />
      <PageListShell>
        <DataGrid
          locale={locale}
          features={LIST_GRID_FEATURES}
          mobilePrimaryColumnId="name"
          exportFilename="egms-compliance-rules"
          viewHref="/compliance-rules/{id}"
          create={{
            label: t(locale, "common.add"),
            title: t(locale, "admin.complianceRulesTitle"),
            description: t(locale, "admin.complianceRulesBody"),
            form: (
              <CreateComplianceRuleForm
                locale={locale}
                defaultCategory={category ?? "VERIFICATION"}
                modal
              />
            ),
          }}
          edit={{
            title: t(locale, "common.update"),
            description: t(locale, "admin.complianceRulesBody"),
            forms: Object.fromEntries(
              rows.map((rule) => [
                rule.code,
                <EditComplianceRuleForm key={rule.code} locale={locale} rule={rule} modal />,
              ]),
            ),
          }}
          rowIds={rows.map((rule) => rule.code)}
          columns={[
            { id: "code", label: t(locale, "common.code") },
            { id: "name", label: t(locale, "common.name") },
            { id: "category", label: t(locale, "admin.ruleCategory"), filterable: true },
            { id: "summary", label: t(locale, "admin.ruleExpression") },
            { id: "severity", label: t(locale, "verification.severity"), filterable: true },
            { id: "enabled", label: t(locale, "admin.enabled"), filterable: true },
          ]}
          empty={t(locale, "admin.emptyComplianceRules")}
          rows={rows.map((rule) => [
            <span key={`${rule.code}-c`} className="font-mono">
              {rule.code}
            </span>,
            rule.name ?? "—",
            rule.category ?? "—",
            complianceRuleGridSummary(locale, rule),
            rule.severity ? (
              <StatusBadge key={`${rule.code}-s`} status={rule.severity} locale={locale} />
            ) : (
              "—"
            ),
            rule.enabled !== false ? (
              <StatusBadge key={`${rule.code}-e`} status="ACTIVE" locale={locale} />
            ) : (
              <StatusBadge key={`${rule.code}-e`} status="RETIRED" locale={locale} />
            ),
          ])}
          searchValues={rows.map((rule) =>
            [
              rule.code,
              rule.name,
              rule.category,
              rule.severity,
              complianceRuleGridSummary(locale, rule),
            ]
              .filter(Boolean)
              .join(" "),
          )}
          sortValues={rows.map((rule) => ({
            code: rule.code,
            name: rule.name ?? "",
            category: rule.category ?? "",
            summary: complianceRuleGridSummary(locale, rule),
            severity: rule.severity ?? "",
            enabled: rule.enabled !== false ? "1" : "0",
          }))}
        />
      </PageListShell>
    </>
  );
}
