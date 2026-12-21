import { notFound } from "next/navigation";
import { listIntegrationRequests } from "@/lib/api/edge";
import { ButtonLink } from "@/components/ui/Button";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { canManageFactoryDevice } from "@/lib/auth/permissions";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function IntegrationRequestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(true),
  ]);
  const { user } = session;
  if (!canManageFactoryDevice(user)) return <ForbiddenState locale={locale} />;

  const rows = await query((token) => listIntegrationRequests(token));
  if (!rows.ok) return <PageFailure locale={locale} error={rows.error} />;
  const row = rows.data.find((item) => item.id === id);
  if (!row) notFound();

  const echoSuccess =
    String(row.status ?? "").toUpperCase() === "SUCCESS" && !row.error?.trim();

  return (
    <>
      <PageHeader
        locale={locale}
        title={row.operation ?? id.slice(0, 8)}
        status={row.status}
        description={t(locale, "ops.integrationsBody")}
        breadcrumbLabels={{ [id]: row.operation ?? id.slice(0, 8) }}
        actions={
          <ButtonLink href="/integrations" variant="ghost">
            {t(locale, "ops.integrationsBackToList")}
          </ButtonLink>
        }
      />
      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField label={t(locale, "ops.operation")} value={row.operation} mono />
              <DetailField label={t(locale, "common.created")} value={formatDate(row.createdAt, locale)} />
              <DetailField label={t(locale, "ops.correlation")} value={row.correlationId} mono />
              <DetailField label={t(locale, "ops.systemCode")} value={row.systemCode} />
              <DetailField label={t(locale, "ops.idempotencyKey")} value={row.idempotencyKey} mono />
              <DetailField label={t(locale, "common.message")} value={row.error} />
            </DetailFieldGrid>
          </DetailPanel>
        }
        aside={
          echoSuccess ? (
            <LifecycleAside locale={locale} title={t(locale, "common.notes")}>
              <p className="text-sm text-ink-soft">{t(locale, "ops.integrationEchoHint")}</p>
            </LifecycleAside>
          ) : (
            <LifecycleAside locale={locale} title={t(locale, "common.actions")} />
          )
        }
      />
    </>
  );
}
