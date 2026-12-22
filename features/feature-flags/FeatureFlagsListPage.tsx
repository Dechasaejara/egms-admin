import "server-only";

import type { AuthUser, FeatureFlag } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions"; // pragma: allowlist secret
import { listFeatureFlagsForFeature } from "@/features/feature-flags/api";
import { CreateFeatureFlagForm } from "@/features/feature-flags/forms/CreateFeatureFlagForm";
import { parseFeatureFlagsListUrlQuery } from "@/features/feature-flags/schemas";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { featureFlagEffectKey } from "@/features/feature-flags/feature-flag-effects";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { toServerPagination } from "@/lib/list-pagination";
import { query, type FeatureResult } from "@/lib/query";

type FeatureFlagsListModel = {
  rows: FeatureFlag[];
  serverPagination: ReturnType<typeof toServerPagination>;
};

async function loadFeatureFlagsListModel(
  actor: AuthUser,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<FeatureFlagsListModel>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" }; // pragma: allowlist secret

  const urlQuery = parseFeatureFlagsListUrlQuery(params);
  const flags = await query((token) =>
    listFeatureFlagsForFeature(token, {
      page: urlQuery.page,
      pageSize: urlQuery.pageSize,
    }),
  );
  if (!flags.ok) return { kind: "error", error: flags.error };

  return {
    kind: "ok",
    data: {
      rows: flags.data.data,
      serverPagination: toServerPagination(
        flags.data.pageInfo,
        urlQuery.pageSize,
        urlQuery.page,
      ),
    },
  };
}

export async function FeatureFlagsListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadFeatureFlagsListModel(actor, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { rows, serverPagination } = model.data;

  return (
    <>
      <PageHeader
        title={t(locale, "admin.flagsTitle")} // pragma: allowlist secret
        description={t(locale, "admin.flagsBody")} // pragma: allowlist secret
        locale={locale}
        meta={
          <span>
            {t(locale, "grid.recordCount", { count: serverPagination.totalItems })}
          </span>
        }
      />
      <PageListShell>
        <DataGrid
          locale={locale}
          features={SERVER_LIST_GRID_FEATURES}
          serverPagination={serverPagination}
          create={{
            label: t(locale, "admin.newFlag"), // pragma: allowlist secret
            title: t(locale, "admin.newFlag"), // pragma: allowlist secret
            description: t(locale, "admin.flagsBody"), // pragma: allowlist secret
            form: <CreateFeatureFlagForm locale={locale} />,
          }}
          edit={{
            title: t(locale, "common.update"),
            description: t(locale, "admin.flagsBody"), // pragma: allowlist secret
            forms: Object.fromEntries(
              rows.map((flag) => [
                flag.id!,
                <CreateFeatureFlagForm key={flag.id} locale={locale} flag={flag} />,
              ]),
            ),
          }}
          viewHref="/feature-flags/{id}"
          rowIds={rows.map((flag) => flag.id!)}
          columns={[
            { id: "key", label: t(locale, "admin.flagKey") }, // pragma: allowlist secret
            { id: "effect", label: t(locale, "admin.flagEffect") }, // pragma: allowlist secret
            { id: "status", label: t(locale, "common.status") },
            { id: "rollout", label: t(locale, "admin.rollout") }, // pragma: allowlist secret
            { id: "environment", label: t(locale, "admin.environment") }, // pragma: allowlist secret
          ]}
          empty={t(locale, "admin.emptyFlags")} // pragma: allowlist secret
          rows={rows.map((flag) => {
            const effectKey = featureFlagEffectKey(flag.key);
            return [
              <span key={`${flag.id}-k`} className="font-mono">
                {flag.key}
              </span>,
              effectKey ? t(locale, effectKey) : "—",
              <StatusBadge
                key={`${flag.id}-s`}
                status={flag.status}
                locale={locale}
              />,
              String(flag.rolloutPercent ?? 0),
              flag.environment ?? "default",
            ];
          })}
        />
      </PageListShell>
    </>
  );
}
