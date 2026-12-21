import "server-only";

import Link from "next/link";
import {
  approveLicenseAction,
  rejectLicenseAction,
  reviewLicenseAction,
  submitLicenseAction,
  withdrawLicenseAction,
} from "@/lib/actions/licenses";
import { getOrganization } from "@/lib/api/organizations";
import { listStorageObjects } from "@/lib/api/storage";
import type {
  AuthUser,
  LicenseApplication,
  Organization,
  StorageObject,
} from "@/lib/api/types";
import {
  canApproveLicense,
  canCreateLicense,
  canReadLicense,
} from "@/lib/auth/permissions";
import { getLicenseApplicationForFeature } from "@/features/licenses/api";
import { LicenseApplicationDocumentsPanel } from "@/features/licenses/components/LicenseApplicationDocumentsPanel";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  ForbiddenState,
  PageFailure,
  SectionFailure,
} from "@/components/ui/QueryState";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { formatDate } from "@/lib/format";
import { licenseTypeLabel, t, type Locale } from "@/lib/i18n";
import { isImporterOrg } from "@/lib/org-type";
import { query, queryRecord, type FeatureResult, type QueryResult } from "@/lib/query";
import { licenseApplicationActions, normalizeStatus } from "@/lib/workflow";

type LicenseApplicationDetailModel = {
  application: LicenseApplication;
  organization: QueryResult<Organization> | null;
  documents: QueryResult<StorageObject[]> | null;
  canCreate: boolean;
  canApprove: boolean;
};

function idList(ids?: string[]) {
  if (!ids?.length) return undefined;
  return ids.map((value) => value.slice(0, 8)).join(", ");
}

async function loadLicenseApplicationDetailModel(
  actor: AuthUser,
  id: string,
): Promise<FeatureResult<LicenseApplicationDetailModel>> {
  if (!canReadLicense(actor)) return { kind: "forbidden" };

  const application = await queryRecord((token) =>
    getLicenseApplicationForFeature(token, id),
  );
  if (!application.ok) return { kind: "error", error: application.error };

  const item = application.data;
  const organization = item.organizationId
    ? await queryRecord((token) => getOrganization(token, item.organizationId))
    : null;
  const documents = item.organizationId
    ? await query((token) =>
        listStorageObjects(token, {
          resourceType: "LICENSE_APPLICATION",
          resourceId: item.id,
        }),
      )
    : null;

  return {
    kind: "ok",
    data: {
      application: item,
      organization,
      documents,
      canCreate: canCreateLicense(actor),
      canApprove: canApproveLicense(actor),
    },
  };
}

export async function LicenseApplicationDetailPage({
  locale,
  actor,
  applicationId,
}: {
  locale: Locale;
  actor: AuthUser;
  applicationId: string;
}) {
  const model = await loadLicenseApplicationDetailModel(actor, applicationId);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { application: item, organization, documents, canCreate, canApprove } =
    model.data;
  const importer = organization?.ok ? isImporterOrg(organization.data) : false;
  const status = normalizeStatus(item.status);
  const canAttachDocuments =
    canCreate && (status === "DRAFT" || status === "SUBMITTED");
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
            {actions.submit && canCreate ? (
              <WorkflowForm
                locale={locale}
                action={submitLicenseAction.bind(null, applicationId)}
                label={t(locale, "actions.submit")}
                variant="ghost"
              />
            ) : null}
            {actions.review && canApprove ? (
              <WorkflowForm
                locale={locale}
                action={reviewLicenseAction.bind(null, applicationId)}
                label={t(locale, "actions.review")}
                reasonField={false}
              />
            ) : null}
            {actions.approve && canApprove ? (
              <WorkflowForm
                locale={locale}
                action={approveLicenseAction.bind(null, applicationId)}
                label={t(locale, "actions.approveIssue")}
                reasonField={false}
              />
            ) : null}
            {actions.reject && canApprove ? (
              <WorkflowForm
                locale={locale}
                action={rejectLicenseAction.bind(null, applicationId)}
                label={t(locale, "actions.reject")}
                variant="danger"
                needsReason
              />
            ) : null}
            {actions.withdraw && canCreate ? (
              <WorkflowForm
                locale={locale}
                action={withdrawLicenseAction.bind(null, applicationId)}
                label={t(locale, "actions.withdraw")}
                variant="ghost"
                reasonField={false}
              />
            ) : null}
          </LifecycleAside>
        }
      />
    </>
  );
}
