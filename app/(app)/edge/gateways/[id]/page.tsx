import { notFound } from "next/navigation";
import {
  activateGatewayAction,
  rotateGatewayKeyAction,
  suspendGatewayAction,
} from "@/lib/actions/operations";
import { getEdgeGateway, listEdgeGateways } from "@/lib/api/edge";
import type { EdgeGateway } from "@/lib/api/types";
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
import { canApproveStamps, canReadStamps } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query, queryRecord } from "@/lib/query";

export default async function EdgeGatewayPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canReadStamps(user)) return <ForbiddenState locale={locale} />;

  const { id } = await params;
  const queryParams = await searchParams;
  const national = canApproveStamps(user);
  let row: EdgeGateway;

  if (national) {
    const record = await queryRecord((token) => getEdgeGateway(token, id));
    if (!record.ok) return <PageFailure locale={locale} error={record.error} />;
    row = record.data;
  } else {
    const organizationId =
      user.organizationId || (await resolveOrganizationScope(queryParams.organizationId));
    if (!organizationId) notFound();
    const rows = await query((token) => listEdgeGateways(token, organizationId));
    if (!rows.ok) return <PageFailure locale={locale} error={rows.error} />;
    const found = rows.data.find((item) => item.id === id);
    if (!found) notFound();
    row = found;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={row.gatewayCode ?? id.slice(0, 8)}
        status={row.status}
        description={t(locale, "ops.edgeBody")}
      />
      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField label={t(locale, "ops.gatewayCode")} value={row.gatewayCode} mono />
              <DetailField label={t(locale, "ops.hardwareSerial")} value={row.hardwareSerial} mono />
              <DetailField label={t(locale, "common.facility")} value={row.facilityId} mono />
              <DetailField label={t(locale, "ops.lastSeen")} value={formatDate(row.lastSeenAt, locale)} />
              <DetailField label={t(locale, "ops.mode")} value={row.operatingMode} />
            </DetailFieldGrid>
          </DetailPanel>
        }
        aside={
          <LifecycleAside locale={locale} title={t(locale, "common.actions")}>
            {national ? (
              <>
                <MutationForm action={rotateGatewayKeyAction.bind(null, row.id)} locale={locale}>
                  <SubmitButton locale={locale} variant="secondary">
                    {t(locale, "ops.rotateKey")}
                  </SubmitButton>
                </MutationForm>
                <MutationForm action={suspendGatewayAction.bind(null, row.id)} locale={locale}>
                  <SubmitButton locale={locale} variant="secondary">
                    {t(locale, "ops.suspend")}
                  </SubmitButton>
                </MutationForm>
                <MutationForm action={activateGatewayAction.bind(null, row.id)} locale={locale}>
                  <SubmitButton locale={locale}>{t(locale, "ops.activate")}</SubmitButton>
                </MutationForm>
              </>
            ) : null}
          </LifecycleAside>
        }
      />
    </>
  );
}
