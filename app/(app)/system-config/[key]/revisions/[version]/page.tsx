import { notFound } from "next/navigation";
import { rollbackConfigAction } from "@/lib/actions/admin";
import { listConfigRevisions, listSystemConfig } from "@/lib/api/admin";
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
import { requireAdminPage } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { formatConfigValue } from "@/lib/system-config";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function SystemConfigRevisionPage({
  params,
}: {
  params: Promise<{ key: string; version: string }>;
}) {
  const [{ key: rawKey, version: rawVersion }, { locale }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
    const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

    const key = decodeURIComponent(rawKey);
  const encodedKey = encodeURIComponent(key);
  const version = Number(rawVersion);
  if (!Number.isFinite(version)) notFound();

  const [configs, revisions] = await Promise.all([
    query((token) => listSystemConfig(token)),
    query((token) => listConfigRevisions(token, key)),
  ]);
  if (!configs.ok) {
    return <PageFailure locale={locale} error={configs.error} />;
  }
  if (!revisions.ok) {
    return <PageFailure locale={locale} error={revisions.error} />;
  }

  const config = configs.data.find((item) => item.key === key);
  const revision = revisions.data.find((item) => item.version === version);
  if (!config || !revision) notFound();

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
              <DetailField label={t(locale, "admin.configKey")} value={config.key} mono />
              <DetailField label={t(locale, "common.number")} value={String(revision.version)} />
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
