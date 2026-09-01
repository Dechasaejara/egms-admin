import Link from "next/link";
import {
  approveFacilityAction,
  closeFacilityAction,
  suspendFacilityAction,
} from "@/lib/actions/facilities";
import { getFacility } from "@/lib/api/facilities";
import { getOrganization } from "@/lib/api/organizations";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
  DetailSummary,
  WorkflowStack,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageStat } from "@/components/ui/PageSection";
import { PageFailure } from "@/components/ui/QueryState";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { titleCase } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { queryRecord } from "@/lib/query";
import { facilityActions } from "@/lib/workflow";

function geoRef(id?: string) {
  return id ? id.slice(0, 8) : undefined;
}

export default async function FacilityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { id } = await params;
  const facility = await queryRecord((token) => getFacility(token, id));
  if (!facility.ok) {
    return <PageFailure locale={locale} error={facility.error} />;
  }

  const site = facility.data;
  const organization = site.organizationId
    ? await queryRecord((token) => getOrganization(token, site.organizationId))
    : null;
  const actions = facilityActions(site.status);

  return (
    <>
      <PageHeader
        locale={locale}
        titleEn={site.nameEn}
        titleAm={site.nameAm}
        status={site.status}
        meta={
          <>
            <span>{titleCase(site.type)}</span>
            {organization?.ok ? (
              <Link href={`/organizations/${site.organizationId}`} className="text-brand">
                <BilingualName
                  en={organization.data.legalNameEn}
                  am={organization.data.legalNameAm}
                  locale={locale}
                />
              </Link>
            ) : (
              <span className="font-mono">{site.organizationId.slice(0, 8)}</span>
            )}
          </>
        }
      />

      <DetailSummary>
        <PageStat label={t(locale, "common.type")} value={titleCase(site.type)} />
        <PageStat
          label={t(locale, "common.organization")}
          value={
            organization?.ok ? (
              <BilingualName
                en={organization.data.legalNameEn}
                am={organization.data.legalNameAm}
                locale={locale}
              />
            ) : (
              "—"
            )
          }
        />
        <PageStat label={t(locale, "common.address")} value={site.addressLine1 ?? "—"} />
        <PageStat
          label={t(locale, "facilities.code")}
          value={site.code ? <span className="font-mono">{site.code}</span> : "—"}
        />
      </DetailSummary>

      <DetailLayout
        main={
          <DetailPanel
            title={t(locale, "detail.profile")}
            description={t(locale, "facilities.profileHint")}
          >
            <DetailFieldGrid>
              <DetailField
                label={t(locale, "common.name")}
                value={
                  <BilingualName en={site.nameEn} am={site.nameAm} locale={locale} />
                }
              />
              <DetailField label={t(locale, "common.address")} value={site.addressLine1} />
            </DetailFieldGrid>
          </DetailPanel>
        }
        aside={
          <>
            <DetailPanel
              title={t(locale, "facilities.lifecycle")}
              description={t(locale, "facilities.lifecycleHint")}
              className="detail-panel-aside"
            >
              <WorkflowStack>
                {actions.approve ? (
                  <WorkflowForm
                    locale={locale}
                    action={approveFacilityAction.bind(null, id)}
                    label={t(locale, "actions.approve")}
                  />
                ) : null}
                {actions.suspend ? (
                  <WorkflowForm
                    locale={locale}
                    action={suspendFacilityAction.bind(null, id)}
                    label={t(locale, "actions.suspend")}
                    variant="danger"
                    needsReason
                  />
                ) : null}
                {actions.close ? (
                  <WorkflowForm
                    locale={locale}
                    action={closeFacilityAction.bind(null, id)}
                    label={t(locale, "actions.close")}
                    variant="danger"
                    needsReason
                  />
                ) : null}
              </WorkflowStack>
            </DetailPanel>

            <DetailPanel title={t(locale, "detail.registration")} className="detail-panel-aside">
              <DetailFieldGrid>
                <DetailField
                  label={t(locale, "common.organization")}
                  value={
                    organization?.ok ? (
                      <BilingualName
                        en={organization.data.legalNameEn}
                        am={organization.data.legalNameAm}
                        locale={locale}
                      />
                    ) : (
                      site.organizationId
                    )
                  }
                />
                <DetailField label={t(locale, "common.type")} value={titleCase(site.type)} />
                <DetailField label={t(locale, "facilities.code")} value={site.code} mono />
                <DetailField label={t(locale, "common.region")} value={geoRef(site.regionId)} mono />
                <DetailField label={t(locale, "common.zone")} value={geoRef(site.zoneId)} mono />
                <DetailField label={t(locale, "common.woreda")} value={geoRef(site.woredaId)} mono />
                <DetailField label={t(locale, "common.kebele")} value={geoRef(site.kebeleId)} mono />
              </DetailFieldGrid>
            </DetailPanel>
          </>
        }
      />
    </>
  );
}
