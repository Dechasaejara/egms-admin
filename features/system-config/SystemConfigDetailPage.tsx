import "server-only";

import { notFound } from "next/navigation";
import type { AuthUser, ConfigRevision, SystemConfig } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import {
  getSystemConfigForFeature,
  listConfigRevisionsForFeature,
} from "@/features/system-config/api";
import { SystemConfigValueSummary } from "@/features/system-config/components/SystemConfigValueSummary";
import { EditSystemConfigForm } from "@/features/system-config/forms/EditSystemConfigForm";
import { DataGrid } from "@/components/ui/DataGrid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import { query, queryRecord, type FeatureResult, type QueryResult } from "@/lib/query";
import { formatConfigValue } from "@/lib/system-config";

type SystemConfigDetailModel = {
  config: SystemConfig;
  revisions: QueryResult<ConfigRevision[]>;
  encodedKey: string;
};

async function loadSystemConfigDetailModel(
  actor: AuthUser,
  rawKey: string,
): Promise<FeatureResult<SystemConfigDetailModel>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" };

  const key = decodeURIComponent(rawKey);
  const encodedKey = encodeURIComponent(key);
  const [config, revisions] = await Promise.all([
    queryRecord((token) => getSystemConfigForFeature(token, key)),
    query((token) => listConfigRevisionsForFeature(token, key)),
  ]);

  if (!config.ok) {
    if (config.error.status === 404) notFound();
    return { kind: "error", error: config.error };
  }

  return {
    kind: "ok",
    data: {
      config: config.data,
      revisions,
      encodedKey,
    },
  };
}

export async function SystemConfigDetailPage({
  locale,
  actor,
  configKey,
}: {
  locale: Locale;
  actor: AuthUser;
  configKey: string;
}) {
  const model = await loadSystemConfigDetailModel(actor, configKey);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { config, revisions, encodedKey } = model.data;
  const key = config.key;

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
                <DetailField
                  label={t(locale, "admin.configKey")}
                  value={config.key}
                  mono
                />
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
                    [
                      item.version,
                      item.createdAt,
                      formatConfigValue({ key, value: item.value }, locale),
                    ]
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
