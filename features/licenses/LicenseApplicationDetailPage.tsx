import "server-only";

import Link from "next/link";
import {
  approveLicenseAction,
  rejectLicenseAction,
  reviewLicenseAction,
  submitLicenseAction,
  withdrawLicenseAction,
} from "@/features/licenses/actions";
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
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
  DetailSummaryStrip,
  DetailTabTableCard,
} from "@dechasaejara/react";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import {
  ForbiddenState,
  PageFailure,
  SectionFailure,
} from "@/components/ui/QueryState";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { formatDate, titleCase } from "@/lib/format";
import { licenseTypeLabel, t, type Locale } from "@/lib/i18n";
import { isImporterOrg } from "@/lib/org-type";
import { query, queryRecord, type FeatureResult, type QueryResult } from "@/lib/query";
import { licenseApplicationActions, normalizeStatus } from "@/features/workflows/workflow";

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
  const typeLabel = item.licenseType
    ? licenseTypeLabel(locale, item.licenseType)
    : t(locale, "licenses.application");
  const entityCode = applicationId.slice(0, 8);
  const facilityCount = item.facilityIds?.length ?? 0;
  const productCount = item.productIds?.length ?? 0;
  const documentCount = documents?.ok ? documents.data.length : null;

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/licenses"
        parentLabel={t(locale, "nav.licenses")}
        currentLabel={typeLabel}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="license"
        ariaLabel={t(locale, "common.entitySummary")}
        title={t(locale, "licenses.application")}
        subtitle={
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
        verified={status === "APPROVED"}
        verifiedLabel={t(locale, "common.verified")}
        status={item.status}
        meta={[
          {
            id: "id",
            label: t(locale, "common.application"),
            value: entityCode,
            icon: "uid",
            mono: true,
          },
          {
            id: "type",
            label: t(locale, "licenses.licenseType"),
            value: typeLabel,
            icon: "license",
          },
          {
            id: "created",
            label: t(locale, "common.created"),
            value: formatDate(item.createdAt, locale),
            icon: "calendar",
          },
          {
            id: "updated",
            label: t(locale, "common.updated"),
            value: formatDate(item.updatedAt, locale),
            icon: "refresh",
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "facilities",
            label: t(locale, "common.coveredFacilities"),
            value: importer ? "—" : facilityCount,
            tone: "primary",
            icon: "facility",
          },
          {
            id: "products",
            label: t(locale, "common.authorizedSkus"),
            value: productCount,
            tone: "blue",
            icon: "product",
          },
          {
            id: "documents",
            label: t(locale, "licenses.documents"),
            value: documentCount ?? "—",
            tone: "gold",
            icon: "audit",
            tabId: "application-documents",
          },
        ]}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="application-overview"
              title={t(locale, "licenses.applicationOverviewTitle")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewSplit
                overview={
                  <DetailOverviewCard
                    title={t(locale, "licenses.applicationOverviewTitle")}
                    description={t(locale, "licenses.applicationOverviewHint")}
                    icon="license"
                  >
                    <DetailFieldGrid>
                      <DetailField
                        icon="uid"
                        label={t(locale, "common.application")}
                        value={item.id}
                        mono
                      />
                      <DetailField
                        icon="license"
                        label={t(locale, "licenses.licenseType")}
                        value={typeLabel}
                      />
                      <DetailField
                        icon="org"
                        label={t(locale, "common.organization")}
                        value={
                          organization?.ok ? (
                            <Link
                              href={`/organizations/${item.organizationId}`}
                              className="ui-link"
                            >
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
                          icon="facility"
                          label={t(locale, "licenses.linkedFacilities")}
                          value={idList(item.facilityIds)}
                          mono
                        />
                      ) : null}
                      <DetailField
                        icon="product"
                        label={t(locale, "licenses.linkedProducts")}
                        value={idList(item.productIds)}
                        mono
                      />
                      <DetailField
                        icon="calendar"
                        label={t(locale, "common.created")}
                        value={formatDate(item.createdAt, locale)}
                      />
                      <DetailField
                        icon="refresh"
                        label={t(locale, "common.updated")}
                        value={formatDate(item.updatedAt, locale)}
                      />
                      <DetailField
                        icon="audit"
                        label={t(locale, "common.reason")}
                        value={item.reason}
                      />
                    </DetailFieldGrid>
                  </DetailOverviewCard>
                }
                lifecycle={
                  <DetailLifecyclePanel
                    locale={locale}
                    title={t(locale, "licenses.lifecycle")}
                    description={t(locale, "common.lifecycleHint")}
                    steps={[
                      {
                        id: "created",
                        label: t(locale, "common.created"),
                        at: item.createdAt,
                      },
                      {
                        id: "updated",
                        label: t(locale, "common.updated"),
                        at: item.updatedAt,
                      },
                    ]}
                    status={item.status}
                    statusMessage={
                      <>
                        {t(locale, "licenses.applicationStatusCurrently")}{" "}
                        <strong>{titleCase(item.status ?? "")}</strong>
                      </>
                    }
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
                  </DetailLifecyclePanel>
                }
              />
            </DetailPanel>

            <DetailTabTableCard
              id="application-documents"
              title={t(locale, "licenses.documents")}
              description={t(locale, "licenses.documentsSectionHint")}
              tabIcon="audit"
              recordsLabel={
                documents?.ok
                  ? t(locale, "common.recordsShown", {
                      count: String(documents.data.length),
                    })
                  : undefined
              }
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
            </DetailTabTableCard>
          </>
        }
      />
    </>
  );
}
