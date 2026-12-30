import "server-only";

import Link from "next/link";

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
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
} from "@dechasaejara/react";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query, queryRecord, type FeatureResult } from "@/lib/query";
import { normalizeStatus } from "@/features/workflows/workflow";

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
  const title =
    locale === "am" ? row.nameAm || row.nameEn : row.nameEn || row.nameAm;
  const entityCode = row.code ?? partnerId.slice(0, 8);
  const active = normalizeStatus(row.status) === "ACTIVE";

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/distribution"
        parentLabel={t(locale, "nav.distribution")}
        currentLabel={title}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="org"
        ariaLabel={t(locale, "common.entitySummary")}
        title={<BilingualName en={row.nameEn} am={row.nameAm} locale={locale} />}
        subtitle={row.type ? titleCase(row.type) : undefined}
        verified={active}
        verifiedLabel={t(locale, "common.verified")}
        status={row.status}
        meta={[
          {
            id: "code",
            label: t(locale, "common.code"),
            value: row.code,
            icon: "uid",
            mono: true,
          },
          {
            id: "type",
            label: t(locale, "ops.partnerType"),
            value: row.type ? titleCase(row.type) : undefined,
            icon: "org",
          },
          {
            id: "radius",
            label: t(locale, "ops.radiusKm"),
            value: row.distributionRadiusKm ?? undefined,
            icon: "pin",
          },
          {
            id: "address",
            label: t(locale, "common.address"),
            value: row.addressLine1,
            icon: "pin",
          },
        ]}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="distribution-overview"
              title={t(locale, "ops.distributionOverviewTitle")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewSplit
                overview={
                  <DetailOverviewCard
                    title={t(locale, "ops.distributionOverviewTitle")}
                    description={t(locale, "ops.distributionOverviewHint")}
                    icon="org"
                  >
                    <DetailFieldGrid>
                      <DetailField
                        icon="uid"
                        label={t(locale, "common.code")}
                        value={row.code}
                        mono
                      />
                      <DetailField
                        icon="org"
                        label={t(locale, "ops.partnerType")}
                        value={row.type ? titleCase(row.type) : undefined}
                      />
                      <DetailField
                        icon="pin"
                        label={t(locale, "ops.latitude")}
                        value={row.latitude ?? "—"}
                      />
                      <DetailField
                        icon="pin"
                        label={t(locale, "ops.longitude")}
                        value={row.longitude ?? "—"}
                      />
                      <DetailField
                        icon="pin"
                        label={t(locale, "ops.radiusKm")}
                        value={row.distributionRadiusKm ?? "—"}
                      />
                      <DetailField
                        icon="pin"
                        label={t(locale, "common.address")}
                        value={row.addressLine1}
                      />
                    </DetailFieldGrid>
                  </DetailOverviewCard>
                }
                lifecycle={
                  <DetailLifecyclePanel
                    locale={locale}
                    title={t(locale, "ops.distributionLifecycle")}
                    description={t(locale, "ops.distributionLifecycleHint")}
                    status={row.status}
                    statusMessage={
                      <>
                        {t(locale, "ops.distributionStatusCurrently")}{" "}
                        <strong>{titleCase(row.status ?? "")}</strong>
                      </>
                    }
                  >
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
                  </DetailLifecyclePanel>
                }
              />
            </DetailPanel>
            {model.data.canUpdate ? (
              <DetailPanel
                id="distribution-edit"
                title={t(locale, "ops.distributionEditAction")}
                tabLabel={t(locale, "grid.edit")}
                tabIcon="record"
              >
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
      />
    </>
  );
}