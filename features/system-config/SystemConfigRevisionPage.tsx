import "server-only";

import { notFound } from "next/navigation";
import type { AuthUser, ConfigRevision, SystemConfig } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { rollbackConfigAction } from "@/lib/actions/admin";
import {
  getSystemConfigForFeature,
  listConfigRevisionsForFeature,
} from "@/features/system-config/api";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside, lifecycleFormClass } from "@/components/ui/LifecycleAside";
import { Button } from "@/components/ui/Button";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { query, queryRecord, type FeatureResult } from "@/lib/query";
import { formatConfigValue } from "@/lib/system-config";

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

  return (
    <>
      <PageHeader
        locale={locale}
        title={`${config.key} v${revision.version}`}
        description={config.description}
        breadcrumbLabels={{
          [encodedKey]: config.key,
        }}
        meta={<span>{formatDate(revision.createdAt, locale)}</span>}
      />

      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField
                label={t(locale, "admin.configKey")}
                value={config.key}
                mono
              />
              <DetailField
                label={t(locale, "common.number")}
                value={String(revision.version)}
              />
              <DetailField
                label={t(locale, "admin.configValue")}
                value={
                  redacted
                    ? t(locale, "admin.redacted")
                    : formatConfigValue({ key, value: revision.value }, locale)
                }
              />
              <DetailField
                label={t(locale, "common.created")}
                value={formatDate(revision.createdAt, locale)}
              />
            </DetailFieldGrid>
          </DetailPanel>
        }
        aside={
          <LifecycleAside
            locale={locale}
            title={t(locale, "admin.revisions")}
            description={t(locale, "common.lifecycleHint")}
          >
            <ConfirmForm
              locale={locale}
              action={rollbackConfigAction.bind(null, key, revision.version)}
              className={lifecycleFormClass}
            >
              <Button type="submit" variant="danger" layout="full">
                {t(locale, "admin.rollback")}
              </Button>
            </ConfirmForm>
          </LifecycleAside>
        }
      />
    </>
  );
}
