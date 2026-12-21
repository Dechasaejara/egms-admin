import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { listFeatureFlags } from "@/lib/api/admin";
import { CreateFeatureFlagForm } from "@/components/forms/CreateFeatureFlagForm";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireAdminPage } from "@/lib/dal";
import { featureFlagEffectKey } from "@/lib/feature-flag-effects";
import { t } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function FeatureFlagsPage() {
  const { locale } = await loadPageBootstrap();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const flags = await query((token) => listFeatureFlags(token));
  if (!flags.ok) {
    return <PageFailure locale={locale} error={flags.error} />;
  }

  const rows = flags.data.filter((flag) => flag.id);

  return (
    <>
      <PageHeader
        title={t(locale, "admin.flagsTitle")}
        description={t(locale, "admin.flagsBody")}
        locale={locale}
      />
      <PageListShell>
        <DataGrid
          locale={locale}
          features={LIST_GRID_FEATURES}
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
              <StatusBadge key={`${flag.id}-s`} status={flag.status} locale={locale} />,
              String(flag.rolloutPercent ?? 0),
              flag.environment ?? "default",
            ];
          })}
        />
      </PageListShell>
    </>
  );
}
