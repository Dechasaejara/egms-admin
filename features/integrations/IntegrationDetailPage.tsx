import "server-only";

import { notFound } from "next/navigation";
import type { AuthUser, IntegrationRequest } from "@/lib/api/types";
import { canManageFactoryDevice } from "@/lib/auth/permissions";
import { listIntegrationRequestsLookupForFeature } from "@/features/integrations/api";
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
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { query, type FeatureResult } from "@/lib/query";

async function loadIntegrationDetailModel(
  actor: AuthUser,
  id: string,
): Promise<FeatureResult<IntegrationRequest>> {
  if (!canManageFactoryDevice(actor)) return { kind: "forbidden" };

  const rows = await query((token) =>
    listIntegrationRequestsLookupForFeature(token),
  );
  if (!rows.ok) return { kind: "error", error: rows.error };
  const row = rows.data.find((item) => item.id === id);
  if (!row) notFound();
  return { kind: "ok", data: row };
}

export async function IntegrationDetailPage({
  locale,
  actor,
  requestId,
}: {
  locale: Locale;
  actor: AuthUser;
  requestId: string;
}) {
  const model = await loadIntegrationDetailModel(actor, requestId);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const row = model.data;
  const echoSuccess =
    String(row.status ?? "").toUpperCase() === "SUCCESS" && !row.error?.trim();

  return (
    <>
      <PageHeader
        locale={locale}
        title={row.operation ?? requestId.slice(0, 8)}
        status={row.status}
        description={t(locale, "ops.integrationsBody")}
        breadcrumbLabels={{ [requestId]: row.operation ?? requestId.slice(0, 8) }}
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
              <DetailField
                label={t(locale, "ops.operation")}
                value={row.operation}
                mono
              />
              <DetailField
                label={t(locale, "common.created")}
                value={formatDate(row.createdAt, locale)}
              />
              <DetailField
                label={t(locale, "ops.correlation")}
                value={row.correlationId}
                mono
              />
              <DetailField
                label={t(locale, "ops.systemCode")}
                value={row.systemCode}
              />
              <DetailField
                label={t(locale, "ops.idempotencyKey")}
                value={row.idempotencyKey}
                mono
              />
              <DetailField label={t(locale, "common.message")} value={row.error} />
            </DetailFieldGrid>
          </DetailPanel>
        }
        aside={
          echoSuccess ? (
            <LifecycleAside locale={locale} title={t(locale, "common.notes")}>
              <p className="text-sm text-ink-soft">
                {t(locale, "ops.integrationEchoHint")}
              </p>
            </LifecycleAside>
          ) : (
            <LifecycleAside locale={locale} title={t(locale, "common.actions")} />
          )
        }
      />
    </>
  );
}
