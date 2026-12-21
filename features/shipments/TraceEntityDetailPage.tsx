import "server-only";

import { notFound } from "next/navigation";
import { getTraceEntityForFeature } from "@/features/shipments/api";
import { PackEntityForms } from "@/features/shipments/components/ShipmentForms";
import type { AuthUser, TraceEntity } from "@/lib/api/types";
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
  return (
    <>
      <PageHeader
        locale={locale}
        title={row.externalIdentifier ?? entityId.slice(0, 8)}
        status={row.status}
        description={t(locale, "ops.shipmentsBody")}
      />
      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField
                label={t(locale, "ops.externalId")}
                value={row.externalIdentifier}
                mono
              />
              <DetailField label={t(locale, "ops.entityType")} value={row.entityType} />
              <DetailField
                label={t(locale, "common.facility")}
                value={row.facilityId}
                mono
              />
            </DetailFieldGrid>
          </DetailPanel>
        }
        aside={
          <LifecycleAside locale={locale} title={t(locale, "ops.pack")}>
            {model.data.canUpdate ? (
              <PackEntityForms
                locale={locale}
                organizationId={model.data.organizationId}
                entityId={row.id}
              />
            ) : null}
          </LifecycleAside>
        }
      />
    </>
  );
}
