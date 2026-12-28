import "server-only";

import Link from "next/link";

import { notFound } from "next/navigation";
import { getTraceEntityForFeature } from "@/features/shipments/api";
import { PackEntityForms } from "@/features/shipments/components/ShipmentForms";
import type { AuthUser, TraceEntity } from "@/lib/api/types";
import { canReadTrace, canUpdateTrace } from "@/lib/auth/permissions";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
} from "@dechasaejara/react";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { queryRecord, type FeatureResult } from "@/lib/query";

type TraceEntityDetailModel = {
  organizationId: string;
  entity: TraceEntity;
  canUpdate: boolean;
};

async function loadTraceEntityDetailModel(
  actor: AuthUser,
  id: string,
  organizationIdParam?: string,
): Promise<FeatureResult<TraceEntityDetailModel>> {
  if (!canReadTrace(actor)) return { kind: "forbidden" };

  const organizationId =
    (await resolveOrganizationScope(organizationIdParam)) || actor.organizationId;
  if (!organizationId) notFound();

  const record = await queryRecord((token) =>
    getTraceEntityForFeature(token, organizationId, id),
  );
  if (!record.ok) return { kind: "error", error: record.error };

  return {
    kind: "ok",
    data: {
      organizationId,
      entity: record.data,
      canUpdate: canUpdateTrace(actor),
    },
  };
}

export async function TraceEntityDetailPage({
  locale,
  actor,
  entityId,
  organizationId,
}: {
  locale: Locale;
  actor: AuthUser;
  entityId: string;
  organizationId?: string;
}) {
  const model = await loadTraceEntityDetailModel(actor, entityId, organizationId);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const row = model.data.entity;
  const title = row.externalIdentifier ?? entityId.slice(0, 8);
  const entityCode = row.externalIdentifier ?? entityId.slice(0, 8);

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/shipments"
        parentLabel={t(locale, "nav.shipments")}
        currentLabel={title}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="inventory"
        ariaLabel={t(locale, "common.entitySummary")}
        title={title}
        subtitle={
          row.entityType ? titleCase(row.entityType) : t(locale, "ops.pack")
        }
        status={row.status}
        meta={[
          {
            id: "external",
            label: t(locale, "ops.externalId"),
            value: row.externalIdentifier,
            icon: "uid",
            mono: true,
          },
          {
            id: "type",
            label: t(locale, "ops.entityType"),
            value: row.entityType ? titleCase(row.entityType) : undefined,
            icon: "inventory",
          },
          {
            id: "facility",
            label: t(locale, "common.facility"),
            value: row.facilityId,
            icon: "facility",
            mono: true,
          },
        ]}
      />

      <DetailLayout
        main={
          <DetailPanel
            id="trace-entity-overview"
            title={t(locale, "ops.traceEntityOverviewTitle")}
            tabLabel={t(locale, "detail.overview")}
            tabIcon="overview"
          >
            <DetailOverviewSplit
              overview={
                <DetailOverviewCard
                  title={t(locale, "ops.traceEntityOverviewTitle")}
                  description={t(locale, "ops.traceEntityOverviewHint")}
                  icon="inventory"
                >
                  <DetailFieldGrid>
                    <DetailField
                      icon="uid"
                      label={t(locale, "ops.externalId")}
                      value={row.externalIdentifier}
                      mono
                    />
                    <DetailField
                      icon="inventory"
                      label={t(locale, "ops.entityType")}
                      value={row.entityType ? titleCase(row.entityType) : undefined}
                    />
                    <DetailField
                      icon="facility"
                      label={t(locale, "common.facility")}
                      value={row.facilityId}
                      mono
                    />
                  </DetailFieldGrid>
                </DetailOverviewCard>
              }
              lifecycle={
                <DetailLifecyclePanel
                  locale={locale}
                  title={t(locale, "ops.traceEntityLifecycle")}
                  description={t(locale, "ops.traceEntityLifecycleHint")}
                  status={row.status}
                  statusMessage={
                    <>
                      {t(locale, "ops.traceEntityStatusCurrently")}{" "}
                      <strong>{titleCase(row.status ?? "")}</strong>
                    </>
                  }
                >
                  {model.data.canUpdate ? (
                    <PackEntityForms
                      locale={locale}
                      organizationId={model.data.organizationId}
                      entityId={row.id}
                    />
                  ) : null}
                </DetailLifecyclePanel>
              }
            />
          </DetailPanel>
        }
      />
    </>
  );
}