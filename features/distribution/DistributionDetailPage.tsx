import "server-only";

import { notFound } from "next/navigation";
import { setPartnerStatusAction } from "@/features/distribution/actions";
import { getDistributionPartnerForFeature } from "@/features/distribution/api";
import { EditDistributionPartnerForm } from "@/features/distribution/forms/EditDistributionPartnerForm";
import { DISTRIBUTION_PARTNER_STATUSES } from "@/features/distribution/schemas";
import { getRegions } from "@/lib/api/reference";
import type { AuthUser, DistributionPartner, ReferenceItem } from "@/lib/api/types";
import {
  canReadDistribution,
  canUpdateDistribution,
} from "@/lib/auth/permissions";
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
import { t, type Locale } from "@/lib/i18n";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query, queryRecord, type FeatureResult } from "@/lib/query";

type DistributionDetailModel = {
  organizationId: string;
  partner: DistributionPartner;
  regions: ReferenceItem[];
  canUpdate: boolean;
};

async function loadDistributionDetailModel(
  actor: AuthUser,
  id: string,
  organizationIdParam?: string,
): Promise<FeatureResult<DistributionDetailModel>> {
  if (!canReadDistribution(actor)) return { kind: "forbidden" };

  const organizationId = await resolveOrganizationScope(organizationIdParam);
  if (!organizationId) notFound();

  const [partner, regions] = await Promise.all([
    queryRecord((token) =>
      getDistributionPartnerForFeature(token, organizationId, id),
    ),
    query((token) => getRegions(token)),
  ]);
  if (!partner.ok) return { kind: "error", error: partner.error };

  const archived = (partner.data.status ?? "").toUpperCase() === "ARCHIVED";
  return {
    kind: "ok",
    data: {
      organizationId,
      partner: partner.data,
      regions: regions.ok ? regions.data : [],
      canUpdate: canUpdateDistribution(actor) && !archived,
    },
  };
}

export async function DistributionDetailPage({
  locale,
  actor,
  partnerId,
  organizationId,
}: {
  locale: Locale;
  actor: AuthUser;
  partnerId: string;
  organizationId?: string;
}) {
  const model = await loadDistributionDetailModel(
    actor,
    partnerId,
    organizationId,
  );
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const row = model.data.partner;
  const nextStatuses = DISTRIBUTION_PARTNER_STATUSES.filter(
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
                <DetailField
                  label={t(locale, "ops.radiusKm")}
                  value={row.distributionRadiusKm ?? "—"}
                />
                <DetailField label={t(locale, "common.address")} value={row.addressLine1} />
              </DetailFieldGrid>
            </DetailPanel>
            {model.data.canUpdate ? (
              <DetailPanel title={t(locale, "grid.edit")}>
                <EditDistributionPartnerForm
                  locale={locale}
                  organizationId={model.data.organizationId}
                  partner={row}
                  regions={model.data.regions}
                />
              </DetailPanel>
            ) : null}
          </>
        }
        aside={
          <LifecycleAside locale={locale} title={t(locale, "common.status")}>
            {model.data.canUpdate
              ? nextStatuses.map((status) => (
                  <MutationForm
                    key={status}
                    action={setPartnerStatusAction.bind(
                      null,
                      model.data.organizationId,
                      row.id,
                      status,
                    )}
                    locale={locale}
                  >
                    <SubmitButton
                      locale={locale}
                      variant={status === "ARCHIVED" ? "danger" : "secondary"}
                    >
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
