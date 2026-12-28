import "server-only";

import Link from "next/link";

import { notFound } from "next/navigation";
import type { AuthUser, ConfigRevision, SystemConfig } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import {
  getSystemConfigForFeature,
  listConfigRevisionsForFeature,
} from "@/features/system-config/api";
import { SystemConfigValueSummary } from "@/features/system-config/components/SystemConfigValueSummary";
import { EditSystemConfigForm } from "@/features/system-config/forms/EditSystemConfigForm";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailOverviewCard,
  DetailSummaryStrip,
} from "@dechasaejara/react";
import { DataGrid } from "@/components/ui/DataGrid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import { query, queryRecord, type FeatureResult, type QueryResult } from "@/lib/query";
import { formatConfigValue } from "@/features/system-config/system-config";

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

function revisionValueLabel(
  locale: Locale,
  key: string,
  value: ConfigRevision["value"],
) {
  if (
    value &&
    typeof value === "object" &&
    "redacted" in value &&
    (value as { redacted?: boolean }).redacted
  ) {
    return "—";
  }
  return formatConfigValue({ key, value }, locale);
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
  const versionLabel =
    config.version != null ? String(config.version) : "—";

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/system-config"
        parentLabel={t(locale, "nav.systemConfig")}
        currentLabel={key}
        entityCode={key}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="record"
        ariaLabel={t(locale, "common.entitySummary")}
        title={key}
        subtitle={config.description}
        meta={[
          {
            id: "environment",
            label: t(locale, "ops.nodeEnv"),
            value: config.environment ?? "default",
            icon: "org",
          },
          {
            id: "version",
            label: t(locale, "common.number"),
            value: versionLabel,
            icon: "record",
            mono: true,
          },
          {
            id: "value",
            label: t(locale, "common.details"),
            value: formatConfigValue(config, locale),
            icon: "uid",
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "version",
            label: t(locale, "common.number"),
            value: versionLabel,
            tone: "primary",
            icon: "record",
            tabId: "config-overview",
          },
          {
            id: "environment",
            label: t(locale, "ops.nodeEnv"),
            value: config.environment ?? "default",
            tone: "blue",
            icon: "org",
            tabId: "config-overview",
          },
        ]}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="config-overview"
              title={t(locale, "detail.overview")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewCard
                title={t(locale, "nav.systemConfig")}
                description={t(locale, "common.lifecycleHint")}
                icon="record"
              >
                <DetailFieldGrid>
                  <DetailField
                    icon="uid"
                    label={t(locale, "common.code")}
                    value={config.key}
                    mono
                  />
                  <DetailField
                    icon="org"
                    label={t(locale, "ops.nodeEnv")}
                    value={config.environment ?? "default"}
                  />
                  <DetailField
                    icon="record"
                    label={t(locale, "common.number")}
                    value={versionLabel}
                  />
                  {config.isSensitive ? (
                    <DetailField
                      icon="shield"
                      label={t(locale, "common.notes")}
                      value="•••"
                    />
                  ) : null}
                  <DetailField
                    icon="record"
                    label={t(locale, "common.notes")}
                    value={config.description}
                  />
                  <DetailField
                    icon="uid"
                    label={t(locale, "common.details")}
                    value={formatConfigValue(config, locale)}
                  />
                </DetailFieldGrid>
              </DetailOverviewCard>
            </DetailPanel>

            <DetailPanel
              id="config-value"
              title={t(locale, "common.details")}
              tabLabel={t(locale, "common.details")}
              tabIcon="record"
            >
              <SystemConfigValueSummary locale={locale} config={config} />
            </DetailPanel>

            <DetailPanel
              id="config-revisions"
              title={t(locale, "audit.title")}
              tabLabel={t(locale, "audit.title")}
              tabIcon="audit"
            >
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
                    t(locale, "common.details"),
                    t(locale, "common.created"),
                  ]}
                  rows={revisions.data.map((item) => [
                    item.version,
                    <span key={`${item.version}-v`} className="text-sm">
                      {revisionValueLabel(locale, key, item.value)}
                    </span>,
                    formatDate(item.createdAt, locale),
                  ])}
                  searchValues={revisions.data.map((item) =>
                    [
                      item.version,
                      item.createdAt,
                      revisionValueLabel(locale, key, item.value),
                    ]
                      .filter(Boolean)
                      .join(" "),
                  )}
                  sortValues={revisions.data.map((item) => ({
                    number: item.version,
                    created: item.createdAt,
                  }))}
                  empty={t(locale, "reference.empty")}
                />
              )}
            </DetailPanel>

            <DetailPanel
              id="config-edit"
              title={t(locale, "common.update")}
              tabLabel={t(locale, "grid.edit")}
              tabIcon="edit"
            >
              <EditSystemConfigForm locale={locale} config={config} />
            </DetailPanel>
          </>
        }
      />
    </>
  );
}