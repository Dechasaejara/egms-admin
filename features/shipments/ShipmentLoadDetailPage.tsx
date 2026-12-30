import "server-only";

import Link from "next/link";

import { notFound } from "next/navigation";
import { getShipmentForFeature } from "@/features/shipments/api";
import { ShipmentLoadForms } from "@/features/shipments/components/ShipmentForms";
import type { AuthUser, Shipment } from "@/lib/api/types";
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

type ShipmentLoadDetailModel = {
  organizationId: string;
  shipment: Shipment;
  canUpdate: boolean;
};

async function loadShipmentLoadDetailModel(
  actor: AuthUser,
  id: string,
  organizationIdParam?: string,
): Promise<FeatureResult<ShipmentLoadDetailModel>> {
  if (!canReadTrace(actor)) return { kind: "forbidden" };

  const organizationId =
    (await resolveOrganizationScope(organizationIdParam)) || actor.organizationId;
  if (!organizationId) notFound();

  const record = await queryRecord((token) =>
    getShipmentForFeature(token, organizationId, id),
  );
  if (!record.ok) return { kind: "error", error: record.error };

  return {
    kind: "ok",
    data: {
      organizationId,
      shipment: record.data,
      canUpdate: canUpdateTrace(actor),
    },
  };
}

export async function ShipmentLoadDetailPage({
  locale,
  actor,
  shipmentId,
  organizationId,
}: {
  locale: Locale;
  actor: AuthUser;
  shipmentId: string;
  organizationId?: string;
}) {
  const model = await loadShipmentLoadDetailModel(
    actor,
    shipmentId,
    organizationId,
  );
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const row = model.data.shipment;
  const title = row.reference ?? shipmentId.slice(0, 8);
  const entityCode = row.reference ?? shipmentId.slice(0, 8);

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
        subtitle={t(locale, "ops.shipmentsBody")}
        status={row.status}
        meta={[
          {
            id: "source",
            label: t(locale, "ops.source"),
            value: row.sourceFacilityId,
            icon: "facility",
            mono: true,
          },
          {
            id: "destination",
            label: t(locale, "ops.destination"),
            value: row.destinationFacilityId,
            icon: "pin",
            mono: true,
          },
        ]}
      />

      <DetailLayout
        main={
          <DetailPanel
            id="shipment-overview"
            title={t(locale, "ops.shipmentOverviewTitle")}
            tabLabel={t(locale, "detail.overview")}
            tabIcon="overview"
          >
            <DetailOverviewSplit
              overview={
                <DetailOverviewCard
                  title={t(locale, "ops.shipmentOverviewTitle")}
                  description={t(locale, "ops.shipmentOverviewHint")}
                  icon="inventory"
                >
                  <DetailFieldGrid>
                    <DetailField
                      icon="facility"
                      label={t(locale, "ops.source")}
                      value={row.sourceFacilityId}
                      mono
                    />
                    <DetailField
                      icon="pin"
                      label={t(locale, "ops.destination")}
                      value={row.destinationFacilityId}
                      mono
                    />
                  </DetailFieldGrid>
                </DetailOverviewCard>
              }
              lifecycle={
                <DetailLifecyclePanel
                  locale={locale}
                  title={t(locale, "ops.shipmentLifecycle")}
                  description={t(locale, "ops.shipmentLifecycleHint")}
                  status={row.status}
                  statusMessage={
                    <>
                      {t(locale, "ops.shipmentStatusCurrently")}{" "}
                      <strong>{titleCase(row.status ?? "")}</strong>
                    </>
                  }
                >
                  {model.data.canUpdate ? (
                    <ShipmentLoadForms
                      locale={locale}
                      organizationId={model.data.organizationId}
                      shipmentId={row.id}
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