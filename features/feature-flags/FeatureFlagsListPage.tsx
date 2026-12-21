import "server-only";

import type { AuthUser, FeatureFlag } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { listFeatureFlagsForFeature } from "@/features/feature-flags/api";
import { CreateFeatureFlagForm } from "@/features/feature-flags/forms/CreateFeatureFlagForm";
import { parseFeatureFlagsListUrlQuery } from "@/features/feature-flags/list-query";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { featureFlagEffectKey } from "@/lib/feature-flag-effects";
import { t, type Locale } from "@/lib/i18n";
import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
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
  if (!hasAdminSystem(actor)) return { kind: "forbidden" };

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
        title={t(locale, "admin.flagsTitle")}
        description={t(locale, "admin.flagsBody")}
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
          features={LIST_GRID_FEATURES}
          serverPagination={serverPagination}
          create={{
            label: t(locale, "admin.newFlag"),
            title: t(locale, "admin.newFlag"),
            description: t(locale, "admin.flagsBody"),
            form: <CreateFeatureFlagForm locale={locale} />,
          }}
          edit={{
            title: t(locale, "common.update"),
            description: t(locale, "admin.flagsBody"),
            forms: Object.fromEntries(
              rows.map((flag) => [
                flag.id!,
                <CreateFeatureFlagForm key={flag.id} locale={locale} flag={flag} />,
              ]),
            ),
          }}
          viewHref="/feature-flags/{id}"
          rowIds={rows.map((flag) => flag.id!)}
          searchValues={rows.map((flag) =>
            [flag.key, flag.status, flag.environment, flag.rolloutPercent]
              .filter((value) => value != null && value !== "")
              .join(" "),
          )}
          sortValues={rows.map((flag) => ({
            key: flag.key,
            effect: featureFlagEffectKey(flag.key) ?? "",
            status: flag.status,
            rollout: flag.rolloutPercent ?? 0,
            environment: flag.environment ?? "",
          }))}
          columns={[
            { id: "key", label: t(locale, "admin.flagKey") },
            { id: "effect", label: t(locale, "admin.flagEffect") },
            { id: "status", label: t(locale, "common.status") },
            { id: "rollout", label: t(locale, "admin.rollout") },
            { id: "environment", label: t(locale, "admin.environment") },
          ]}
          empty={t(locale, "admin.emptyFlags")}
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
