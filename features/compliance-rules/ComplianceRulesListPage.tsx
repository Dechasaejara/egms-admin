import "server-only";

import { Suspense } from "react";
import type { AuthUser } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions"; // pragma: allowlist secret
import { listComplianceRulesForFeature } from "@/features/compliance-rules/api";
import {
  ComplianceRulesListGrid,
  type ComplianceRulesListGridModel,
} from "@/features/compliance-rules/components/ComplianceRulesListGrid";
import { parseComplianceRulesListUrlQuery } from "@/features/compliance-rules/schemas";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import { query, type FeatureResult } from "@/lib/query";

async function loadComplianceRulesListModel(
  actor: AuthUser,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<ComplianceRulesListGridModel>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" }; // pragma: allowlist secret

  const urlQuery = parseComplianceRulesListUrlQuery(params);
  const rules = await query((token) =>
    listComplianceRulesForFeature(token, {
      category: urlQuery.category,
      page: urlQuery.page,
      pageSize: urlQuery.pageSize,
    }),
  );
  if (!rules.ok) return { kind: "error", error: rules.error };

  const serverPagination = toServerPagination(
    rules.data.pageInfo,
    urlQuery.pageSize,
    urlQuery.page,
  );

  return {
    kind: "ok",
    data: {
      rows: rules.data.data,
      totalItems: serverPagination.totalItems,
      listQuery: {
        ...urlQuery,
        page: serverPagination.page,
        pageSize: serverPagination.pageSize,
      },
    },
  };
}

export async function ComplianceRulesListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadComplianceRulesListModel(actor, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "admin.complianceRulesTitle")} // pragma: allowlist secret
        description={t(locale, "admin.complianceRulesBody")} // pragma: allowlist secret
        meta={
          <span>
            {t(locale, "grid.recordCount", { count: model.data.totalItems })}
          </span>
        }
      />
      <PageListShell>
        <Suspense fallback={<RouteSkeleton />}>
          <ComplianceRulesListGrid locale={locale} model={model.data} />
        </Suspense>
      </PageListShell>
    </>
  );
}
