import Link from "next/link";
import { notFound } from "next/navigation";
import {
  revokeDeviceAction,
  rotateDeviceKeyAction,
  suspendDeviceAction,
} from "@/lib/actions/operations";
import { getEdgeDevice, listEdgeDevices } from "@/lib/api/edge";
import type { EdgeDevice } from "@/lib/api/types";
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
import {
  canManageFactoryDevice,
  canReadFactoryDevice,
} from "@/lib/auth/permissions";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query, queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function EdgeDevicePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const [{ id }, queryParams, { locale, session }] = await Promise.all([
    params,
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user } = session;
  if (!canReadFactoryDevice(user)) return <ForbiddenState locale={locale} />;

  const national = canManageFactoryDevice(user);
  let row: EdgeDevice;

  if (national) {
    const record = await queryRecord((token) => getEdgeDevice(token, id));
    if (!record.ok) return <PageFailure locale={locale} error={record.error} />;
    row = record.data;
  } else {
    const organizationId =
      user.organizationId || (await resolveOrganizationScope(queryParams.organizationId));
    if (!organizationId) notFound();
    const rows = await query((token) => listEdgeDevices(token, organizationId));
    if (!rows.ok) return <PageFailure locale={locale} error={rows.error} />;
    const found = rows.data.find((item) => item.id === id);
    if (!found) notFound();
    row = found;
  }

  const orgScope =
    queryParams.organizationId ?? user.organizationId ?? row.organizationId ?? "";
  const edgeListHref = orgScope ? `/edge?organizationId=${encodeURIComponent(orgScope)}` : "/edge";

  return (
    <>
      <PageHeader
        locale={locale}
        title={row.deviceCode ?? id.slice(0, 8)}
        status={row.status}
        description={t(locale, "ops.edgeBody")}
        breadcrumbLabels={{ [id]: row.deviceCode ?? id.slice(0, 8) }}
      />
      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField label={t(locale, "ops.deviceCode")} value={row.deviceCode} mono />
              <DetailField label={t(locale, "ops.deviceType")} value={row.type} />
              <DetailField
                label={t(locale, "common.facility")}
                value={
                  row.facilityId ? (
                    <Link href={`/facilities/${row.facilityId}`} className="page-crumb-link font-mono">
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
                      href={
                        orgScope
                          ? `/edge/gateways/${row.edgeGatewayId}?organizationId=${encodeURIComponent(orgScope)}`
                          : `/edge/gateways/${row.edgeGatewayId}`
                      }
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
              <DetailField label={t(locale, "ops.lastSeen")} value={formatDate(row.lastSeenAt, locale)} />
            </DetailFieldGrid>
            <p className="mt-4 text-sm">
              <Link href={edgeListHref} className="ui-link">
                {t(locale, "ops.edgeBackToFleet")}
              </Link>
            </p>
          </DetailPanel>
        }
        aside={
          <LifecycleAside locale={locale} title={t(locale, "common.actions")}>
            {national ? (
              <>
                <p className="mb-3 text-sm text-ink-soft">{t(locale, "ops.edgeKeyRotateHint")}</p>
                <MutationForm action={rotateDeviceKeyAction.bind(null, row.id, "edge")} locale={locale}>
                  <SubmitButton locale={locale} variant="secondary">
                    {t(locale, "ops.rotateKey")}
                  </SubmitButton>
                </MutationForm>
                <MutationForm action={suspendDeviceAction.bind(null, row.id, "edge")} locale={locale}>
                  <SubmitButton locale={locale} variant="secondary">
                    {t(locale, "ops.suspend")}
                  </SubmitButton>
                </MutationForm>
                <MutationForm action={revokeDeviceAction.bind(null, row.id, "edge")} locale={locale}>
                  <SubmitButton locale={locale} variant="danger">
                    {t(locale, "ops.revoke")}
                  </SubmitButton>
                </MutationForm>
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
