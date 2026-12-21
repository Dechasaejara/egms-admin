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
import { listStorageObjects } from "@/lib/api/storage";
import { LicenseApplicationDocumentsPanel } from "@/components/licenses/LicenseApplicationDocumentsPanel";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { formatDate } from "@/lib/format";
import { licenseTypeLabel, t } from "@/lib/i18n";
import { isImporterOrg } from "@/lib/org-type";
import { query, queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { licenseApplicationActions, normalizeStatus } from "@/lib/workflow";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

function idList(ids?: string[]) {
  if (!ids?.length) return undefined;
  return ids.map((value) => value.slice(0, 8)).join(", ");
}

export default async function LicenseApplicationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, { locale }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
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
  const importer = organization?.ok ? isImporterOrg(organization.data) : false;
  const status = normalizeStatus(item.status);
  const canAttachDocuments = status === "DRAFT" || status === "SUBMITTED";
  const documents = item.organizationId
    ? await query((token) =>
        listStorageObjects(token, {
          resourceType: "LICENSE_APPLICATION",
          resourceId: item.id,
        }),
      )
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
            <Link href={`/organizations/${item.organizationId}`} className="ui-link">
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
          <>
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
                    <Link href={`/organizations/${item.organizationId}`} className="ui-link">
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
              {!importer ? (
                <DetailField
                  label={t(locale, "licenses.linkedFacilities")}
                  value={idList(item.facilityIds)}
                  mono
                />
              ) : null}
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
          <DetailPanel
            title={t(locale, "licenses.documents")}
            description={t(locale, "licenses.documentsSectionHint")}
          >
            {documents?.ok ? (
              <LicenseApplicationDocumentsPanel
                locale={locale}
                applicationId={item.id}
                organizationId={item.organizationId}
                canAttach={canAttachDocuments}
                objects={documents.data}
              />
            ) : documents && !documents.ok ? (
              <SectionFailure locale={locale} error={documents.error} />
            ) : null}
          </DetailPanel>
          </>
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
