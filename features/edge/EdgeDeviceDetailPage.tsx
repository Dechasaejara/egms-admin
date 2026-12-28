import "server-only";

import Link from "next/link";
import { notFound } from "next/navigation";
import type { AuthUser, EdgeDevice } from "@/lib/api/types";
import {
  canManageFactoryDevice,
  canReadFactoryDevice,
} from "@/lib/auth/permissions";
import { listEdgeDevicesLookupForFeature } from "@/features/edge/api";
import {
  revokeDeviceAction,
  rotateDeviceKeyAction,
  suspendDeviceAction,
} from "@/lib/actions/operations";
import { edgeGatewayHref, edgeListHref } from "@/features/edge/schemas";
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
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { formatDate, titleCase } from "@/lib/format";
import { edgeDeviceActions } from "@/features/workflows/workflow";
import { t, type Locale } from "@/lib/i18n";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query, type FeatureResult } from "@/lib/query";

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
  const entityCode = row.deviceCode ?? deviceId.slice(0, 8);
  const title = row.deviceCode ?? deviceId.slice(0, 8);

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref={listHref}
        parentLabel={t(locale, "nav.edgeGateways")}
        currentLabel={title}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="inventory"
        ariaLabel={t(locale, "common.entitySummary")}
        title={title}
        subtitle={t(locale, "ops.edgeRegisterDeviceHint")}
        status={row.status}
        meta={[
          {
            id: "code",
            label: t(locale, "ops.deviceCode"),
            value: row.deviceCode,
            icon: "uid",
            mono: true,
          },
          {
            id: "type",
            label: t(locale, "ops.deviceType"),
            value: row.type ? titleCase(row.type) : undefined,
            icon: "line",
          },
          {
            id: "facility",
            label: t(locale, "common.facility"),
            value: row.facilityId ? (
              <Link href={`/facilities/${row.facilityId}`} className="ui-link font-mono">
                {row.facilityId}
              </Link>
            ) : (
              "—"
            ),
            icon: "facility",
            mono: Boolean(row.facilityId),
          },
          {
            id: "last-seen",
            label: t(locale, "ops.lastSeen"),
            value: formatDate(row.lastSeenAt, locale),
            icon: "calendar",
          },
        ]}
      />

      <DetailLayout
        main={
          <DetailPanel
            id="edge-device-overview"
            title={t(locale, "detail.overview")}
            tabLabel={t(locale, "detail.overview")}
            tabIcon="overview"
          >
            <DetailOverviewSplit
              overview={
                <DetailOverviewCard
                  title={t(locale, "detail.overview")}
                  description={t(locale, "ops.edgeRegisterDeviceHint")}
                  icon="inventory"
                >
                  <DetailFieldGrid>
                    <DetailField
                      icon="uid"
                      label={t(locale, "ops.deviceCode")}
                      value={row.deviceCode}
                      mono
                    />
                    <DetailField
                      icon="line"
                      label={t(locale, "ops.deviceType")}
                      value={row.type ? titleCase(row.type) : "—"}
                    />
                    <DetailField
                      icon="facility"
                      label={t(locale, "common.facility")}
                      value={
                        row.facilityId ? (
                          <Link
                            href={`/facilities/${row.facilityId}`}
                            className="ui-link font-mono"
                          >
                            {row.facilityId}
                          </Link>
                        ) : (
                          "—"
                        )
                      }
                    />
                    <DetailField
                      icon="shield"
                      label={t(locale, "ops.gatewayCode")}
                      value={
                        row.edgeGatewayId ? (
                          <Link
                            href={edgeGatewayHref(row.edgeGatewayId, orgScope || undefined)}
                            className="ui-link font-mono"
                          >
                            {row.edgeGatewayId}
                          </Link>
                        ) : (
                          "—"
                        )
                      }
                    />
                    <DetailField
                      icon="line"
                      label={t(locale, "ops.productionLineId")}
                      value={row.productionLineId ?? "—"}
                      mono={Boolean(row.productionLineId)}
                    />
                    <DetailField
                      icon="calendar"
                      label={t(locale, "ops.lastSeen")}
                      value={formatDate(row.lastSeenAt, locale)}
                    />
                  </DetailFieldGrid>
                </DetailOverviewCard>
              }
              lifecycle={
                <DetailLifecyclePanel
                  locale={locale}
                  title={t(locale, "common.actions")}
                  description={t(locale, "common.lifecycleHint")}
                  status={row.status}
                  statusMessage={
                    <>
                      {t(locale, "common.statusCurrently")}{" "}
                      <strong>{titleCase(row.status ?? "")}</strong>
                    </>
                  }
                >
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
                </DetailLifecyclePanel>
              }
            />
          </DetailPanel>
        }
      />
    </>
  );
}