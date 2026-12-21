import { notFound } from "next/navigation";
import { rollbackConfigAction } from "@/lib/actions/admin";
import { listConfigRevisions, listSystemConfig } from "@/lib/api/admin";
import { SystemConfigValueSummary } from "@/components/admin/SystemConfigValueSummary";
import { EditSystemConfigForm } from "@/components/forms/EditSystemConfigForm";
import { DataGrid } from "@/components/ui/DataGrid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { requireAdminPage } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { formatConfigValue } from "@/lib/system-config";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function SystemConfigDetailPage({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const [{ key: rawKey }, { locale }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
    const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

    const key = decodeURIComponent(rawKey);
  const encodedKey = encodeURIComponent(key);
  const [configs, revisions] = await Promise.all([
    query((token) => listSystemConfig(token)),
    query((token) => listConfigRevisions(token, key)),
  ]);

  if (!configs.ok) {
    return <PageFailure locale={locale} error={configs.error} />;
  }

  const config = configs.data.find((item) => item.key === key);
  if (!config) notFound();

  return (
    <>
      <PageHeader
        locale={locale}
        title={config.key}
        description={config.description}
        meta={<span className="font-mono">{config.environment ?? "default"}</span>}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <DetailFieldGrid>
                <DetailField label={t(locale, "admin.configKey")} value={config.key} mono />
                <DetailField
                  label={t(locale, "admin.environment")}
                  value={config.environment ?? "default"}
                />
                <DetailField
                  label={t(locale, "common.number")}
                  value={config.version != null ? String(config.version) : undefined}
                />
                <DetailField
                  label={t(locale, "admin.sensitive")}
                  value={config.isSensitive ? t(locale, "admin.sensitive") : undefined}
                />
                <DetailField
                  label={t(locale, "common.notes")}
                  value={config.description}
                />
                <DetailField
                  label={t(locale, "admin.configValue")}
                  value={formatConfigValue(config, locale)}
                />
              </DetailFieldGrid>
            </DetailPanel>
            <DetailPanel title={t(locale, "admin.configValue")}>
              <SystemConfigValueSummary locale={locale} config={config} />
            </DetailPanel>
            <DetailPanel title={t(locale, "admin.revisions")}>
              {!revisions.ok ? (
                <SectionFailure locale={locale} error={revisions.error} />
              ) : (
                <DataGrid
                  locale={locale}
                  features={NESTED_GRID_FEATURES}
                  exportFilename="egms-config-revisions"
                  viewHref={`/system-config/${encodedKey}/revisions/{id}`}
                  rowIds={revisions.data.map((item) => String(item.version))}
                  columns={[
                    t(locale, "common.number"),
                    t(locale, "admin.configValue"),
                    t(locale, "common.created"),
                  ]}
                  rows={revisions.data.map((item) => [
                    item.version,
                    <span key={`${item.version}-v`} className="text-sm">
                      {item.value &&
                      typeof item.value === "object" &&
                      "redacted" in item.value &&
                      (item.value as { redacted?: boolean }).redacted
                        ? t(locale, "admin.redacted")
                        : formatConfigValue({ key, value: item.value }, locale)}
                    </span>,
                    formatDate(item.createdAt, locale),
                  ])}
                  searchValues={revisions.data.map((item) =>
                    [item.version, item.createdAt, formatConfigValue({ key, value: item.value }, locale)]
                      .filter(Boolean)
                      .join(" "),
                  )}
                  sortValues={revisions.data.map((item) => ({
                    number: item.version,
                    created: item.createdAt,
                  }))}
                  empty={t(locale, "admin.noRevisions")}
                />
              )}
            </DetailPanel>
          </>
        }
        aside={
          <DetailPanel title={t(locale, "admin.editConfigTitle")} tone="aside">
            <EditSystemConfigForm locale={locale} config={config} />
          </DetailPanel>
        }
      />
    </>
  );
}
