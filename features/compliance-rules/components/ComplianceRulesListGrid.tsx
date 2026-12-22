"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ComplianceRule } from "@/lib/api/types";
import {
  CreateComplianceRuleForm,
  EditComplianceRuleForm,
} from "@/features/compliance-rules/forms/ComplianceRuleForms";
import type { ComplianceRulesListUrlQuery } from "@/features/compliance-rules/schemas";
import { COMPLIANCE_RULE_CATEGORIES } from "@/features/compliance-rules/schemas";
import {
  DataGrid,
  type DataGridQuery,
} from "@/components/ui/DataGrid";
import { ServerListToolbar } from "@/components/ui/ServerListToolbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { complianceRuleGridSummary } from "@/lib/stamp-grid";

export type ComplianceRulesListGridModel = {
  rows: ComplianceRule[];
  totalItems: number;
  listQuery: ComplianceRulesListUrlQuery;
};

function writeComplianceRulesListUrl(
  pathname: string,
  current: URLSearchParams,
  next: DataGridQuery,
  category?: string,
) {
  const params = new URLSearchParams(current.toString());

  if (next.page > 1) params.set("page", String(next.page));
  else params.delete("page");

  params.set("pageSize", String(next.pageSize));

  if (category) params.set("category", category);
  else params.delete("category");

  params.delete("q");
  params.delete("sortBy");
  params.delete("sortOrder");

  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function ComplianceRulesListGrid({
  locale,
  model,
}: {
  locale: Locale;
  model: ComplianceRulesListGridModel;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { rows, totalItems, listQuery } = model;
  const byCode = useMemo(
    () => new Map(rows.map((rule) => [rule.code, rule])),
    [rows],
  );

  const query: DataGridQuery = {
    search: "",
    sort: null,
    filters: {},
    page: listQuery.page,
    pageSize: listQuery.pageSize,
  };

  const onQueryChange = useCallback(
    (next: DataGridQuery) => {
      router.replace(
        writeComplianceRulesListUrl(
          pathname,
          searchParams,
          next,
          listQuery.category,
        ),
      );
    },
    [listQuery.category, pathname, router, searchParams],
  );

  return (
    <DataGrid
      locale={locale}
      features={SERVER_LIST_GRID_FEATURES}
      query={query}
      onQueryChange={onQueryChange}
      totalItems={totalItems}
      exportFilename="egms-compliance-rules"
      viewHref="/compliance-rules/{id}"
      mobilePrimaryColumnId="name"
      toolbar={
        <ServerListToolbar
          locale={locale}
          facets={[
            {
              param: "category",
              value: listQuery.category ?? "",
              options: COMPLIANCE_RULE_CATEGORIES.map((item) => ({
                value: item,
                label: item,
              })),
              placeholder: t(locale, "grid.allValues"),
              ariaLabel: t(locale, "admin.ruleCategory"), // pragma: allowlist secret
            },
          ]}
        />
      }
      create={{
        label: t(locale, "common.add"),
        title: t(locale, "admin.complianceRulesTitle"), // pragma: allowlist secret
        description: t(locale, "admin.complianceRulesBody"), // pragma: allowlist secret
        form: (
          <CreateComplianceRuleForm
            locale={locale}
            defaultCategory={listQuery.category ?? "VERIFICATION"}
            modal
          />
        ),
      }}
      edit={{
        title: t(locale, "common.update"),
        description: t(locale, "admin.complianceRulesBody"), // pragma: allowlist secret
        renderForm: (code) => {
          const rule = byCode.get(code);
          return rule ? (
            <EditComplianceRuleForm locale={locale} rule={rule} modal />
          ) : null;
        },
      }}
      rowIds={rows.map((rule) => rule.code)}
      columns={[
        { id: "code", label: t(locale, "common.code") },
        { id: "name", label: t(locale, "common.name") },
        { id: "category", label: t(locale, "admin.ruleCategory") }, // pragma: allowlist secret
        { id: "summary", label: t(locale, "admin.ruleExpression") }, // pragma: allowlist secret
        { id: "severity", label: t(locale, "verification.severity") },
        { id: "enabled", label: t(locale, "admin.enabled") }, // pragma: allowlist secret
      ]}
      empty={t(locale, "admin.emptyComplianceRules")} // pragma: allowlist secret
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
    />
  );
}
