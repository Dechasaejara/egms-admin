import "server-only";

import Link from "next/link";

import { notFound } from "next/navigation";
import type { AuthUser, IntegrationRequest } from "@/lib/api/types";
import { canManageFactoryDevice } from "@/lib/auth/permissions";
import { listIntegrationRequestsLookupForFeature } from "@/features/integrations/api";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
  DetailSummaryStrip,
} from "@dechasaejara/react";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { formatDate, titleCase } from "@/lib/format";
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
  const title = row.operation ?? requestId.slice(0, 8);
  const entityCode = requestId.slice(0, 8);

  const overviewCard = (
    <DetailOverviewCard
      title={t(locale, "detail.profile")}
      description={t(locale, "ops.integrationsBody")}
      icon="org"
    >
      <DetailFieldGrid>
        <DetailField
          icon="record"
          label={t(locale, "ops.operation")}
          value={row.operation}
          mono
        />
        <DetailField
          icon="calendar"
          label={t(locale, "common.created")}
          value={formatDate(row.createdAt, locale)}
        />
        <DetailField
          icon="record"
          label={t(locale, "ops.correlation")}
          value={row.correlationId}
          mono
        />
        <DetailField
          icon="org"
          label={t(locale, "ops.systemCode")}
          value={row.systemCode}
        />
        <DetailField
          icon="record"
          label={t(locale, "ops.idempotencyKey")}
          value={row.idempotencyKey}
          mono
        />
        <DetailField
          icon="audit"
          label={t(locale, "common.message")}
          value={row.error}
        />
      </DetailFieldGrid>
    </DetailOverviewCard>
  );

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/integrations"
        parentLabel={t(locale, "nav.erpConnections")}
        currentLabel={title}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="org"
        ariaLabel={t(locale, "common.entitySummary")}
        title={title}
        subtitle={t(locale, "ops.integrationsBody")}
        verified={echoSuccess}
        verifiedLabel={t(locale, "common.verified")}
        status={row.status}
        meta={[
          {
            id: "operation",
            label: t(locale, "ops.operation"),
            value: row.operation,
            icon: "record",
            mono: true,
          },
          {
            id: "system",
            label: t(locale, "ops.systemCode"),
            value: row.systemCode,
            icon: "org",
          },
          {
            id: "correlation",
            label: t(locale, "ops.correlation"),
            value: row.correlationId,
            icon: "record",
            mono: true,
          },
          {
            id: "created",
            label: t(locale, "common.created"),
            value: formatDate(row.createdAt, locale),
            icon: "calendar",
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "status",
            label: t(locale, "common.status"),
            value: row.status ? titleCase(row.status) : "—",
            tone: "primary",
            icon: "shield",
            tabId: "integration-overview",
          },
          {
            id: "operation",
            label: t(locale, "ops.operation"),
            value: row.operation ?? "—",
            tone: "blue",
            icon: "record",
            tabId: "integration-overview",
          },
        ]}
      />

      <DetailLayout
        main={
          <DetailPanel
            id="integration-overview"
            title={t(locale, "detail.overview")}
            tabLabel={t(locale, "detail.overview")}
            tabIcon="overview"
          >
            {echoSuccess ? (
              <DetailOverviewSplit
                overview={overviewCard}
                lifecycle={
                  <DetailLifecyclePanel
                    locale={locale}
                    title={t(locale, "common.notes")}
                    description={t(locale, "ops.integrationEchoHint")}
                    status={row.status}
                    statusMessage={
                      <>
                        {t(locale, "common.statusCurrently")}{" "}
                        <strong>{titleCase(row.status ?? "")}</strong>
                      </>
                    }
                  />
                }
              />
            ) : (
              overviewCard
            )}
          </DetailPanel>
        }
      />
    </>
  );
}