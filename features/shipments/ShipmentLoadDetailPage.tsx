import "server-only";

import { notFound } from "next/navigation";
import { getShipmentForFeature } from "@/features/shipments/api";
import { ShipmentLoadForms } from "@/features/shipments/components/ShipmentForms";
import type { AuthUser, Shipment } from "@/lib/api/types";
import { canReadTrace, canUpdateTrace } from "@/lib/auth/permissions";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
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
  return (
    <>
      <PageHeader
        locale={locale}
        title={row.reference ?? shipmentId.slice(0, 8)}
        status={row.status}
        description={t(locale, "ops.shipmentsBody")}
      />
      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField
                label={t(locale, "ops.source")}
                value={row.sourceFacilityId}
                mono
              />
              <DetailField
                label={t(locale, "ops.destination")}
                value={row.destinationFacilityId}
                mono
              />
            </DetailFieldGrid>
          </DetailPanel>
        }
        aside={
          <LifecycleAside locale={locale} title={t(locale, "ops.allocateEntities")}>
            {model.data.canUpdate ? (
              <ShipmentLoadForms
                locale={locale}
                organizationId={model.data.organizationId}
                shipmentId={row.id}
              />
            ) : null}
          </LifecycleAside>
        }
      />
    </>
  );
}
