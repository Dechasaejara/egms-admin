import { notFound } from "next/navigation";
import { setPartnerStatusAction } from "@/lib/actions/operations";
import { getDistributionPartner } from "@/lib/api/distribution";
import { getRegions } from "@/lib/api/reference";
import { EditDistributionPartnerForm } from "@/components/forms/EditDistributionPartnerForm";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { PageHeader } from "@/components/ui/PageHeader";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import {
  canReadDistribution,
  canUpdateDistribution,
} from "@/lib/auth/permissions";
import { t } from "@/lib/i18n";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query, queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function DistributionPartnerPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const [{ id }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!canReadDistribution(user)) return <ForbiddenState locale={locale} />;

    const queryParams = await searchParams;
  const organizationId = await resolveOrganizationScope(queryParams.organizationId);
  if (!organizationId) notFound();

  const [partner, regions] = await Promise.all([
    queryRecord((token) => getDistributionPartner(token, organizationId, id)),
    query((token) => getRegions(token)),
  ]);
  if (!partner.ok) return <PageFailure locale={locale} error={partner.error} />;

  const row = partner.data;
  const archived = (row.status ?? "").toUpperCase() === "ARCHIVED";
  const canUpdate = canUpdateDistribution(user) && !archived;
  const nextStatuses = ["ACTIVE", "SUSPENDED", "ARCHIVED"].filter(
    (status) => status !== (row.status ?? "").toUpperCase(),
  );

  return (
    <>
      <PageHeader
        locale={locale}
        titleEn={row.nameEn}
        titleAm={row.nameAm}
        status={row.status}
        description={t(locale, "ops.distributionBody")}
      />
      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <DetailFieldGrid>
                <DetailField label={t(locale, "common.code")} value={row.code} mono />
                <DetailField label={t(locale, "ops.partnerType")} value={row.type} />
                <DetailField label={t(locale, "ops.latitude")} value={row.latitude ?? "—"} />
                <DetailField label={t(locale, "ops.longitude")} value={row.longitude ?? "—"} />
                <DetailField label={t(locale, "ops.radiusKm")} value={row.distributionRadiusKm ?? "—"} />
                <DetailField label={t(locale, "common.address")} value={row.addressLine1} />
              </DetailFieldGrid>
            </DetailPanel>
            {canUpdate ? (
              <DetailPanel title={t(locale, "grid.edit")}>
                <EditDistributionPartnerForm
                  locale={locale}
                  organizationId={organizationId}
                  partner={row}
                  regions={regions.ok ? regions.data : []}
                />
              </DetailPanel>
            ) : null}
          </>
        }
        aside={
          <LifecycleAside locale={locale} title={t(locale, "common.status")}>
            {canUpdate
              ? nextStatuses.map((status) => (
                  <MutationForm
                    key={status}
                    action={setPartnerStatusAction.bind(null, organizationId, row.id, status)}
                    locale={locale}
                  >
                    <SubmitButton locale={locale} variant={status === "ARCHIVED" ? "danger" : "secondary"}>
                      {t(locale, `status.${status}`)}
                    </SubmitButton>
                  </MutationForm>
                ))
              : null}
          </LifecycleAside>
        }
      />
    </>
  );
}
