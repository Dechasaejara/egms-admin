import { listFeatureFlags } from "@/lib/api/admin";
import { CreateFeatureFlagForm } from "@/components/forms/CreateFeatureFlagForm";
import { FeatureFlagStatusForm } from "@/components/forms/FeatureFlagStatusForm";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireAdminPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function FeatureFlagsPage() {
  const locale = await getLocale();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const flags = await query((token) => listFeatureFlags(token));
  if (!flags.ok) {
    return <PageFailure locale={locale} error={flags.error} />;
  }

  return (
    <>
      <PageHeader
        title={t(locale, "admin.flagsTitle")}
        description={t(locale, "admin.flagsBody")}
        locale={locale}
      />
      <div className="detail-list-shell">
      <DataGrid
        locale={locale}
        features={{ filters: true }}
        create={{
          label: t(locale, "admin.newFlag"),
          title: t(locale, "admin.newFlag"),
          description: t(locale, "admin.flagsBody"),
          form: <CreateFeatureFlagForm locale={locale} />,
        }}
        rowIds={flags.data.map((flag) => flag.id ?? flag.key)}
        columns={[
          t(locale, "admin.flagKey"),
          t(locale, "common.status"),
          t(locale, "admin.rollout"),
          t(locale, "admin.environment"),
          t(locale, "grid.actions"),
        ]}
        empty={t(locale, "admin.emptyFlags")}
        rows={flags.data.map((flag) => [
          <span key={`${flag.key}-k`} className="font-mono">
            {flag.key}
          </span>,
          <StatusBadge key={`${flag.key}-s`} status={flag.status} locale={locale} />,
          String(flag.rolloutPercent ?? 0),
          flag.environment ?? "default",
          flag.id ? (
            <FeatureFlagStatusForm key={`${flag.key}-a`} locale={locale} flag={flag} />
          ) : (
            "—"
          ),
        ])}
      />
      </div>
    </>
  );

}
