import "server-only";

import Link from "next/link";
import { notFound } from "next/navigation";
import type { AuthUser, EdgeDevice } from "@/lib/api/types";
import {
  canManageFactoryDevice,
  canReadFactoryDevice,
} from "@/lib/auth/permissions";
import {
  getEdgeDeviceForFeature,
  listEdgeDevicesLookupForFeature,
} from "@/features/edge/api";
import {
  revokeDeviceAction,
  rotateDeviceKeyAction,
  suspendDeviceAction,
} from "@/lib/actions/operations";
import { edgeGatewayHref, edgeListHref } from "@/features/edge/list-query";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { formatDate } from "@/lib/format";
import { edgeDeviceActions } from "@/lib/workflow";
import { t, type Locale } from "@/lib/i18n";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query, queryRecord, type FeatureResult } from "@/lib/query";

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

async function loadEdgeDeviceDetailModel(
  actor: AuthUser,
  id: string,
  organizationIdParam?: string,
): Promise<FeatureResult<EdgeDevice>> {
  if (!canReadFactoryDevice(actor)) return { kind: "forbidden" };

  if (canManageFactoryDevice(actor)) {
    const record = await queryRecord((token) => getEdgeDeviceForFeature(token, id));
    if (!record.ok) return { kind: "error", error: record.error };
    return { kind: "ok", data: record.data };
  }

  const organizationId =
    actor.organizationId || (await resolveOrganizationScope(organizationIdParam));
  if (!organizationId) notFound();
  const rows = await query((token) =>
    listEdgeDevicesLookupForFeature(token, organizationId),
  );
  if (!rows.ok) return { kind: "error", error: rows.error };
  const found = rows.data.find((item) => item.id === id);
  if (!found) notFound();
  return { kind: "ok", data: found };
}

export async function EdgeDeviceDetailPage({
  locale,
  actor,
  deviceId,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  deviceId: string;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadEdgeDeviceDetailModel(
    actor,
    deviceId,
    one(params.organizationId),
  );
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const row = model.data;
  const canManage = canManageFactoryDevice(actor);
  const deviceActions = edgeDeviceActions(row.status);
  const orgScope =
    one(params.organizationId) ?? actor.organizationId ?? row.organizationId ?? "";
  const listHref = edgeListHref({
    organizationId: orgScope || undefined,
    tab: "devices",
  });

  return (
    <>
      <PageHeader
        locale={locale}
        title={row.deviceCode ?? deviceId.slice(0, 8)}
        status={row.status}
        description={t(locale, "ops.edgeBody")}
        breadcrumbLabels={{ [deviceId]: row.deviceCode ?? deviceId.slice(0, 8) }}
      />
      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField
                label={t(locale, "ops.deviceCode")}
                value={row.deviceCode}
                mono
              />
              <DetailField label={t(locale, "ops.deviceType")} value={row.type} />
              <DetailField
                label={t(locale, "common.facility")}
                value={
                  row.facilityId ? (
                    <Link
                      href={`/facilities/${row.facilityId}`}
                      className="page-crumb-link font-mono"
                    >
                      {row.facilityId}
                    </Link>
                  ) : (
                    "—"
                  )
                }
              />
              <DetailField
                label={t(locale, "ops.gatewayCode")}
                value={
                  row.edgeGatewayId ? (
                    <Link
                      href={edgeGatewayHref(row.edgeGatewayId, orgScope || undefined)}
                      className="page-crumb-link font-mono"
                    >
                      {row.edgeGatewayId}
                    </Link>
                  ) : (
                    "—"
                  )
                }
              />
              <DetailField
                label={t(locale, "ops.productionLineId")}
                value={row.productionLineId ?? "—"}
                mono={Boolean(row.productionLineId)}
              />
              <DetailField
                label={t(locale, "ops.lastSeen")}
                value={formatDate(row.lastSeenAt, locale)}
              />
            </DetailFieldGrid>
            <p className="mt-4 text-sm">
              <Link href={listHref} className="ui-link">
                {t(locale, "ops.edgeBackToFleet")}
              </Link>
            </p>
          </DetailPanel>
        }
        aside={
          <LifecycleAside locale={locale} title={t(locale, "common.actions")}>
            {canManage ? (
              <>
                <p className="mb-3 text-sm text-ink-soft">
                  {t(locale, "ops.edgeKeyRotateHint")}
                </p>
                <MutationForm
                  action={rotateDeviceKeyAction.bind(null, row.id, "edge")}
                  locale={locale}
                >
                  <SubmitButton locale={locale} variant="secondary">
                    {t(locale, "ops.rotateKey")}
                  </SubmitButton>
                </MutationForm>
                {deviceActions.suspend ? (
                  <MutationForm
                    action={suspendDeviceAction.bind(null, row.id, "edge")}
                    locale={locale}
                  >
                    <SubmitButton locale={locale} variant="secondary">
                      {t(locale, "ops.suspend")}
                    </SubmitButton>
                  </MutationForm>
                ) : null}
                {deviceActions.revoke ? (
                  <MutationForm
                    action={revokeDeviceAction.bind(null, row.id, "edge")}
                    locale={locale}
                  >
                    <SubmitButton locale={locale} variant="danger">
                      {t(locale, "ops.revoke")}
                    </SubmitButton>
                  </MutationForm>
                ) : null}
              </>
            ) : (
              <p className="text-sm text-ink-soft">{t(locale, "ops.taxReadOnly")}</p>
            )}
          </LifecycleAside>
        }
      />
    </>
  );
}
