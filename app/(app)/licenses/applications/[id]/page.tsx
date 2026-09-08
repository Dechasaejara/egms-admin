import Link from "next/link";
import {
  approveLicenseAction,
  rejectLicenseAction,
  reviewLicenseAction,
  submitLicenseAction,
  withdrawLicenseAction,
} from "@/lib/actions/licenses";
import { getLicenseApplication } from "@/lib/api/licenses";
import { getOrganization } from "@/lib/api/organizations";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { formatDate } from "@/lib/format";
import { licenseTypeLabel, t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { queryRecord } from "@/lib/query";
import { licenseApplicationActions } from "@/lib/workflow";

function idList(ids?: string[]) {
  if (!ids?.length) return undefined;
  return ids.map((value) => value.slice(0, 8)).join(", ");
}

export default async function LicenseApplicationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { id } = await params;
  const application = await queryRecord((token) =>
    getLicenseApplication(token, id),
  );
  if (!application.ok) {
    return <PageFailure locale={locale} error={application.error} />;
  }

  const item = application.data;
  const organization = item.organizationId
    ? await queryRecord((token) => getOrganization(token, item.organizationId))
    : null;
  const actions = licenseApplicationActions(item.status);

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "licenses.application")}
        description={
          item.licenseType ? licenseTypeLabel(locale, item.licenseType) : undefined
        }
        status={item.status}
        meta={
          organization?.ok ? (
            <Link href={`/organizations/${item.organizationId}`} className="text-brand">
              <BilingualName
                en={organization.data.legalNameEn}
                am={organization.data.legalNameAm}
                locale={locale}
              />
            </Link>
          ) : (
            <span className="font-mono">{item.organizationId.slice(0, 8)}</span>
          )
        }
      />

      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField
                label={t(locale, "common.application")}
                value={item.id}
                mono
              />
              <DetailField
                label={t(locale, "licenses.licenseType")}
                value={
                  item.licenseType ? licenseTypeLabel(locale, item.licenseType) : undefined
                }
              />
              <DetailField
                label={t(locale, "common.organization")}
                value={
                  organization?.ok ? (
                    <Link href={`/organizations/${item.organizationId}`} className="text-brand">
                      <BilingualName
                        en={organization.data.legalNameEn}
                        am={organization.data.legalNameAm}
                        locale={locale}
                      />
                    </Link>
                  ) : (
                    item.organizationId
                  )
                }
                mono={!organization?.ok}
              />
              <DetailField
                label={t(locale, "licenses.linkedFacilities")}
                value={idList(item.facilityIds)}
                mono
              />
              <DetailField
                label={t(locale, "licenses.linkedProducts")}
                value={idList(item.productIds)}
                mono
              />
              <DetailField
                label={t(locale, "common.created")}
                value={formatDate(item.createdAt, locale)}
              />
              <DetailField
                label={t(locale, "common.updated")}
                value={formatDate(item.updatedAt, locale)}
              />
              <DetailField label={t(locale, "common.reason")} value={item.reason} />
            </DetailFieldGrid>
          </DetailPanel>
        }
        aside={
          <LifecycleAside
            locale={locale}
            title={t(locale, "licenses.lifecycle")}
            description={t(locale, "common.lifecycleHint")}
          >
                {actions.submit ? (
                  <WorkflowForm
                    locale={locale}
                    action={submitLicenseAction.bind(null, id)}
                    label={t(locale, "actions.submit")}
                    variant="ghost"
                  />
                ) : null}
                {actions.review ? (
                  <WorkflowForm
                    locale={locale}
                    action={reviewLicenseAction.bind(null, id)}
                    label={t(locale, "actions.review")}
                    needsReason
                  />
                ) : null}
                {actions.approve ? (
                  <WorkflowForm
                    locale={locale}
                    action={approveLicenseAction.bind(null, id)}
                    label={t(locale, "actions.approveIssue")}
                    needsReason
                  />
                ) : null}
                {actions.reject ? (
                  <WorkflowForm
                    locale={locale}
                    action={rejectLicenseAction.bind(null, id)}
                    label={t(locale, "actions.reject")}
                    variant="danger"
                    needsReason
                  />
                ) : null}
                {actions.withdraw ? (
                  <WorkflowForm
                    locale={locale}
                    action={withdrawLicenseAction.bind(null, id)}
                    label={t(locale, "actions.withdraw")}
                    variant="ghost"
                    needsReason
                  />
                ) : null}
          </LifecycleAside>
        }
      />
    </>
  );
}
