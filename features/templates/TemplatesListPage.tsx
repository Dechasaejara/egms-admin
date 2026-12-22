import "server-only";

import { Suspense } from "react";
import type { AuthUser } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions"; // pragma: allowlist secret
import { getShellLanguages } from "@/lib/app-shell-data";
import {
  listNotificationTemplatesForFeature,
  listTemplateLanguagesForFeature,
} from "@/features/templates/api";
import {
  TemplatesListGrid,
  type TemplatesListGridModel,
} from "@/features/templates/TemplatesListGrid";
import { parseTemplatesListUrlQuery } from "@/features/templates/schemas";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import { query, type FeatureResult } from "@/lib/query";

async function loadTemplatesListModel(
  actor: AuthUser,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<TemplatesListGridModel>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" }; // pragma: allowlist secret

  const urlQuery = parseTemplatesListUrlQuery(params);
  const [templates, adminLanguages] = await Promise.all([ // pragma: allowlist secret
    query((token) => listNotificationTemplatesForFeature(token, urlQuery)),
    query((token) => listTemplateLanguagesForFeature(token)),
  ]);
  if (!templates.ok) return { kind: "error", error: templates.error };

  const languages = adminLanguages.ok // pragma: allowlist secret
    ? adminLanguages // pragma: allowlist secret
    : { ok: true as const, data: await getShellLanguages() };

  const serverPagination = toServerPagination(
    templates.data.pageInfo,
    urlQuery.pageSize,
    urlQuery.page,
  );

  return {
    kind: "ok",
    data: {
      rows: templates.data.data,
      totalItems: serverPagination.totalItems,
      listQuery: {
        page: serverPagination.page,
        pageSize: serverPagination.pageSize,
        limit: serverPagination.pageSize,
      },
      languages,
    },
  };
}

export async function TemplatesListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadTemplatesListModel(actor, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "admin.templatesTitle")} // pragma: allowlist secret
        description={t(locale, "admin.templatesBody")} // pragma: allowlist secret
        meta={
          <span>
            {t(locale, "grid.recordCount", { count: model.data.totalItems })}
          </span>
        }
      />
      <PageListShell>
        <Suspense fallback={<RouteSkeleton />}>
          <TemplatesListGrid locale={locale} model={model.data} />
        </Suspense>
      </PageListShell>
    </>
  );
}
