import "server-only";

import Link from "next/link";

import { notFound } from "next/navigation";
import type { AuthUser, ConfigRevision, SystemConfig } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { rollbackConfigAction } from "@/features/system-config/actions";
import {
  getSystemConfigForFeature,
  listConfigRevisionsForFeature,
} from "@/features/system-config/api";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
} from "@dechasaejara/react";
import { Button } from "@/components/ui/Button";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { query, queryRecord, type FeatureResult } from "@/lib/query";
import { formatConfigValue } from "@/features/system-config/system-config";

type SystemConfigRevisionModel = {
  config: SystemConfig;
  revision: ConfigRevision;
  encodedKey: string;
};

async function loadSystemConfigRevisionModel(
  actor: AuthUser,
  rawKey: string,
  rawVersion: string,
): Promise<FeatureResult<SystemConfigRevisionModel>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" };

  const key = decodeURIComponent(rawKey);
  const encodedKey = encodeURIComponent(key);
  const version = Number(rawVersion);
  if (!Number.isFinite(version)) notFound();

  const [config, revisions] = await Promise.all([
    queryRecord((token) => getSystemConfigForFeature(token, key)),
    query((token) => listConfigRevisionsForFeature(token, key)),
  ]);
  if (!config.ok) {
    if (config.error.status === 404) notFound();
    return { kind: "error", error: config.error };
  }
  if (!revisions.ok) return { kind: "error", error: revisions.error };

  const revision = revisions.data.find((item) => item.version === version);
  if (!revision) notFound();

  return {
    kind: "ok",
    data: {
      config: config.data,
      revision,
      encodedKey,
    },
  };
}

export async function SystemConfigRevisionPage({
  locale,
  actor,
  configKey,
  version,
}: {
  locale: Locale;
  actor: AuthUser;
  configKey: string;
  version: string;
}) {
  const model = await loadSystemConfigRevisionModel(actor, configKey, version);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { config, revision, encodedKey } = model.data;
  const key = config.key;
  const redacted =
    revision.value &&
    typeof revision.value === "object" &&
    "redacted" in revision.value &&
    (revision.value as { redacted?: boolean }).redacted;
  const valueDisplay = redacted
    ? "—"
    : formatConfigValue({ key, value: revision.value }, locale);
  const currentLabel = `${key} v${revision.version}`;

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref={`/system-config/${encodedKey}`}
        parentLabel={key}
        currentLabel={currentLabel}
        entityCode={String(revision.version)}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="record"
        ariaLabel={t(locale, "common.entitySummary")}
        title={currentLabel}
        subtitle={config.description}
        meta={[
          {
            id: "key",
            label: t(locale, "common.code"),
            value: key,
            icon: "uid",
            mono: true,
          },
          {
            id: "version",
            label: t(locale, "common.number"),
            value: String(revision.version),
            icon: "record",
            mono: true,
          },
          {
            id: "created",
            label: t(locale, "common.created"),
            value: formatDate(revision.createdAt, locale),
            icon: "calendar",
          },
        ]}
      />

      <DetailLayout
        main={
          <DetailPanel
            id="revision-overview"
            title={t(locale, "detail.overview")}
            tabLabel={t(locale, "detail.overview")}
            tabIcon="overview"
          >
            <DetailOverviewSplit
              overview={
                <DetailOverviewCard
                  title={t(locale, "nav.systemConfig")}
                  description={t(locale, "common.lifecycleHint")}
                  icon="record"
                >
                  <DetailFieldGrid>
                    <DetailField
                      icon="uid"
                      label={t(locale, "common.code")}
                      value={key}
                      mono
                    />
                    <DetailField
                      icon="record"
                      label={t(locale, "common.number")}
                      value={String(revision.version)}
                    />
                    <DetailField
                      icon="uid"
                      label={t(locale, "common.details")}
                      value={valueDisplay}
                    />
                    <DetailField
                      icon="calendar"
                      label={t(locale, "common.created")}
                      value={formatDate(revision.createdAt, locale)}
                    />
                  </DetailFieldGrid>
                </DetailOverviewCard>
              }
              lifecycle={
                <DetailLifecyclePanel
                  locale={locale}
                  title={t(locale, "common.actions")}
                  description={t(locale, "common.lifecycleHint")}
                  statusMessage={
                    <>
                      {t(locale, "common.statusCurrently")}{" "}
                      <strong>
                        {t(locale, "common.number")} {revision.version}
                      </strong>
                    </>
                  }
                >
                  <ConfirmForm
                    locale={locale}
                    action={rollbackConfigAction.bind(null, key, revision.version)}
                  >
                    <Button type="submit" variant="danger" layout="full">
                      {t(locale, "common.update")}
                    </Button>
                  </ConfirmForm>
                </DetailLifecyclePanel>
              }
            />
          </DetailPanel>
        }
      />
    </>
  );
}