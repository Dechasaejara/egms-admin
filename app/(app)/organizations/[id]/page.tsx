import Link from "next/link";
import {
  activateMemberAction,
  approveOrgAction,
  closeOrgAction,
  reactivateOrgAction,
  rejectKycAction,
  removeMemberAction,
  submitKycAction,
  submitOrgAction,
  suspendOrgAction,
  verifyKycAction,
} from "@/lib/actions/organizations";
import { listFacilities } from "@/lib/api/facilities";
import {
  listLicenseApplications,
  listLicenses,
} from "@/lib/api/licenses";
import {
  getOrganization,
  listAssignableMemberRoles,
  listOrganizationMembers,
} from "@/lib/api/organizations";
import { listProducts } from "@/lib/api/products";
import { NavIcon } from "@/components/layout/NavIcon";
import { InviteMemberForm } from "@/components/forms/InviteMemberForm";
import { OrgEditButton } from "@/components/forms/OrgEditButton";
import { BilingualName } from "@/components/ui/Bilingual";
import { ButtonLink } from "@/components/ui/Button";
import { DataGrid } from "@/components/ui/DataGrid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { GeographyFields } from "@/components/ui/GeographyFields";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { formatDateTime, titleCase } from "@/lib/format";
import { isManufacturerOrg } from "@/lib/org-type";
import { t } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import type { Locale } from "@/lib/i18n";
import type { Organization } from "@/lib/api/types";
import { query, queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { orgActions } from "@/lib/workflow";

function OrgTimeline({ locale, org }: { locale: Locale; org: Organization }) {
  const steps = [
    org.createdAt
      ? { label: t(locale, "orgs.stepRegistered"), at: org.createdAt }
      : null,
    org.kycVerifiedAt
      ? { label: t(locale, "orgs.stepVerified"), at: org.kycVerifiedAt }
      : null,
    org.approvedAt ? { label: t(locale, "orgs.stepApproved"), at: org.approvedAt } : null,
  ].filter((step): step is { label: string; at: string } => step !== null);

  return (
    <ol className="org-timeline">
      {steps.map((step) => (
        <li key={step.label} className="org-timeline-item">
          <span className="org-timeline-mark" aria-hidden>
            <NavIcon name="check" className="org-timeline-check" />
          </span>
          <div className="org-timeline-copy">
            <p className="org-timeline-title">{step.label}</p>
            <p className="org-timeline-time">{formatDateTime(step.at, locale)}</p>
          </div>
        </li>
      ))}
      <li className="org-timeline-item org-timeline-item-current">
        <p className="lifecycle-current">
          <StatusBadge status={org.status} locale={locale} />
          <span>
            {t(locale, "orgs.statusLive", {
              status: titleCase(org.status ?? ""),
            })}
          </span>
        </p>
      </li>
    </ol>
  );
}

function memberName(member: {
  user?: { firstName?: string; lastName?: string; email?: string };
  userId: string;
}) {
  const full = [member.user?.firstName, member.user?.lastName].filter(Boolean).join(" ");
  return full || member.user?.email || member.userId;
}

function categoryLabel(product: {
  goodsCategory?: { nameEn?: string; nameAm?: string; name?: string; code?: string };
  goodsCategoryId: string;
}) {
  const category = product.goodsCategory;
  return {
    en: category?.nameEn || category?.name || category?.code,
    am: category?.nameAm,
    id: product.goodsCategoryId,
  };
}

export default async function OrganizationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, { locale }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
      const organization = await queryRecord((token) => getOrganization(token, id));
  if (!organization.ok) {
    return <PageFailure locale={locale} error={organization.error} />;
  }

  const [members, assignableRoles, facilities, products, applications, licenses] =
    await Promise.all([
      query((token) => listOrganizationMembers(token, id)),
      query((token) => listAssignableMemberRoles(token, id)),
      query((token) => listFacilities(token, id)),
      query((token) => listProducts(token, id)),
      query((token) => listLicenseApplications(token, id)),
      query((token) => listLicenses(token, id)),
    ]);

  const org = organization.data;
  const actions = orgActions(org.status);
  const memberRows = members.ok ? members.data : [];
  const facilityRows = facilities.ok ? facilities.data : [];
  const productRows = products.ok ? products.data : [];
  const applicationRows = applications.ok ? applications.data : [];
  const licenseRows = licenses.ok ? licenses.data : [];

  return (
    <>
      <PageHeader
        locale={locale}
        icon="org"
        titleEn={org.legalNameEn}
        titleAm={org.legalNameAm}
        status={org.status}
        description={
          org.tradeNameEn || org.tradeNameAm
            ? locale === "am"
              ? org.tradeNameAm || org.tradeNameEn
              : org.tradeNameEn || org.tradeNameAm
            : undefined
        }
        banner={
          <div className="record-banner">
            <img src="/MOR.jpg" alt="" className="record-banner-photo" />
          </div>
        }
        meta={
          <>
            <span className="record-fact">
              <span className="record-fact-label">{t(locale, "common.tin")}</span>
              <span className="record-fact-value">{org.tin}</span>
            </span>
            <span className="record-fact">
              <span className="record-fact-label">{t(locale, "orgs.registrationNumber")}</span>
              <span className="record-fact-value">{org.registrationNumber || "—"}</span>
            </span>
            <span className="record-fact">
              <span className="record-fact-label">{t(locale, "common.organizationType")}</span>
              <span className="record-fact-value">{titleCase(org.organizationType)}</span>
            </span>
          </>
        }
      />

      <DetailLayout
        main={
          <>
            <DetailPanel
              title={t(locale, "orgs.overviewTitle")}
              description={t(locale, "orgs.overviewHint")}
              tabLabel={t(locale, "detail.profile")}
              tabIcon="overview"
              icon={<NavIcon name="overview" />}
              actions={<OrgEditButton locale={locale} organization={org} />}
            >
              <DetailFieldGrid>
                <DetailField
                  icon="org"
                  label={t(locale, "common.organizationType")}
                  value={titleCase(org.organizationType)}
                />
                <DetailField icon="record" label={t(locale, "common.tin")} value={org.tin} mono />
                <DetailField
                  icon="license"
                  label={t(locale, "orgs.registrationNumber")}
                  value={org.registrationNumber}
                  mono
                />
                <DetailField icon="mail" label={t(locale, "common.contact")} value={org.contactEmail} />
                <DetailField icon="phone" label={t(locale, "orgs.contactPhone")} value={org.contactPhone} />
                <DetailField icon="globe" label={t(locale, "orgs.website")} value={org.website} />
                <GeographyFields
                  locale={locale}
                  regionId={org.regionId}
                  zoneId={org.zoneId}
                  woredaId={org.woredaId}
                  kebeleId={org.kebeleId}
                />
              </DetailFieldGrid>
            </DetailPanel>

            {isManufacturerOrg(org) ? (
              <DetailPanel
                title={t(locale, "nav.facilities")}
                description={t(locale, "orgs.facilitiesHint")}
                tabIcon="facility"
                actions={
                  <ButtonLink
                    href={`/facilities?organizationId=${id}`}
                    variant="secondary"
                    size="sm"
                  >
                    {t(locale, "orgs.viewAll")}
                  </ButtonLink>
                }
              >
                {facilities.ok ? (
                  <DataGrid
                    locale={locale}
                    features={NESTED_GRID_FEATURES}
                    exportFilename="egms-organization-facilities"
                    viewHref="/facilities/{id}"
                    columns={[
                      t(locale, "common.name"),
                      t(locale, "common.type"),
                      t(locale, "common.status"),
                    ]}
                    rowIds={facilityRows.map((facility) => facility.id)}
                    rows={facilityRows.map((facility) => [
                      <BilingualName
                        key={facility.id}
                        en={facility.nameEn}
                        am={facility.nameAm}
                        locale={locale}
                      />,
                      titleCase(facility.type),
                      <StatusBadge
                        key={`${facility.id}-status`}
                        status={facility.status}
                        locale={locale}
                      />,
                    ])}
                    searchValues={facilityRows.map((facility) =>
                      [
                        facility.nameEn,
                        facility.nameAm,
                        facility.type,
                        facility.status,
                        facility.addressLine1,
                      ]
                        .filter(Boolean)
                        .join(" "),
                    )}
                    sortValues={facilityRows.map((facility) => ({
                      name: facility.nameEn,
                      type: facility.type,
                      status: facility.status,
                    }))}
                    empty={t(locale, "facilities.empty")}
                  />
                ) : (
                  <SectionFailure locale={locale} error={facilities.error} />
                )}
              </DetailPanel>
            ) : null}

            <DetailPanel
              title={t(locale, "nav.products")}
              description={t(locale, "orgs.productsHint")}
              tabIcon="product"
              actions={
                <ButtonLink href={`/catalog?organizationId=${id}`} variant="secondary" size="sm">
                  {t(locale, "orgs.viewAll")}
                </ButtonLink>
              }
            >
              {products.ok ? (
                <DataGrid
                  locale={locale}
                  features={NESTED_GRID_FEATURES}
                  exportFilename="egms-organization-products"
                  viewHref="/catalog/{id}"
                  columns={[
                    t(locale, "common.product"),
                    t(locale, "common.brand"),
                    t(locale, "catalog.goodsCategory"),
                    t(locale, "common.status"),
                  ]}
                  rowIds={productRows.map((product) => product.id)}
                  rows={productRows.map((product) => {
                    const category = categoryLabel(product);
                    return [
                      <BilingualName
                        key={product.id}
                        en={product.nameEn}
                        am={product.nameAm}
                        locale={locale}
                      />,
                      <BilingualName
                        key={`${product.id}-brand`}
                        en={product.brandNameEn}
                        am={product.brandNameAm}
                        locale={locale}
                      />,
                      category.en ? (
                        <Link
                          key={`${product.id}-category`}
                          href={`/reference/categories/${category.id}`}
                          className="page-crumb-link"
                        >
                          <BilingualName en={category.en} am={category.am} locale={locale} />
                        </Link>
                      ) : (
                        "—"
                      ),
                      <StatusBadge
                        key={`${product.id}-status`}
                        status={product.status}
                        locale={locale}
                      />,
                    ];
                  })}
                  searchValues={productRows.map((product) => {
                    const category = categoryLabel(product);
                    return [
                      product.nameEn,
                      product.nameAm,
                      product.brandNameEn,
                      product.brandNameAm,
                      category.en,
                      category.am,
                      product.status,
                    ]
                      .filter(Boolean)
                      .join(" ");
                  })}
                  sortValues={productRows.map((product) => {
                    const category = categoryLabel(product);
                    return {
                      product: product.nameEn,
                      brand: product.brandNameEn,
                      category: category.en,
                      status: product.status,
                    };
                  })}
                  empty={t(locale, "catalog.empty")}
                />
              ) : (
                <SectionFailure locale={locale} error={products.error} />
              )}
            </DetailPanel>

            <DetailPanel
              title={t(locale, "licenses.applications")}
              description={t(locale, "orgs.licensesHint")}
              tabIcon="license"
              actions={
                <ButtonLink href={`/licenses?organizationId=${id}`} variant="secondary" size="sm">
                  {t(locale, "orgs.viewAll")}
                </ButtonLink>
              }
            >
              {applications.ok ? (
                <DataGrid
                  locale={locale}
                  features={NESTED_GRID_FEATURES}
                  exportFilename="egms-organization-license-applications"
                  viewHref="/licenses/applications/{id}"
                  columns={[
                    t(locale, "common.application"),
                    t(locale, "common.type"),
                    t(locale, "common.status"),
                  ]}
                  rowIds={applicationRows.map((item) => item.id)}
                  rows={applicationRows.map((item) => [
                    <span key={item.id} className="font-mono font-medium">
                      {item.id.slice(0, 8)}
                    </span>,
                    item.licenseType ?? "—",
                    <StatusBadge key={`${item.id}-status`} status={item.status} locale={locale} />,
                  ])}
                  searchValues={applicationRows.map((item) =>
                    [item.id, item.licenseType, item.status].filter(Boolean).join(" "),
                  )}
                  sortValues={applicationRows.map((item) => ({
                    application: item.id,
                    type: item.licenseType,
                    status: item.status,
                  }))}
                  empty={t(locale, "licenses.emptyApps")}
                />
              ) : (
                <SectionFailure locale={locale} error={applications.error} />
              )}
            </DetailPanel>

            <DetailPanel title={t(locale, "licenses.issued")} tabIcon="shield">
              {licenses.ok ? (
                <DataGrid
                  locale={locale}
                  features={NESTED_GRID_FEATURES}
                  exportFilename="egms-organization-licenses"
                  viewHref="/licenses/{id}"
                  columns={[
                    t(locale, "common.license"),
                    t(locale, "common.number"),
                    t(locale, "common.status"),
                  ]}
                  rowIds={licenseRows.map((item) => item.id)}
                  rows={licenseRows.map((item) => [
                    <span key={item.id} className="font-mono font-medium">
                      {item.licenseNumber ?? item.id.slice(0, 8)}
                    </span>,
                    item.licenseNumber ?? "—",
                    <StatusBadge key={`${item.id}-status`} status={item.status} locale={locale} />,
                  ])}
                  searchValues={licenseRows.map((item) =>
                    [item.id, item.licenseNumber, item.status].filter(Boolean).join(" "),
                  )}
                  sortValues={licenseRows.map((item) => ({
                    license: item.licenseNumber ?? item.id,
                    number: item.licenseNumber,
                    status: item.status,
                  }))}
                  empty={t(locale, "licenses.emptyIssued")}
                />
              ) : (
                <SectionFailure locale={locale} error={licenses.error} />
              )}
            </DetailPanel>

            <DetailPanel
              title={t(locale, "orgs.members")}
              description={t(locale, "orgs.membersHint")}
              tabIcon="users"
            >
              {members.ok ? (
                <DataGrid
                  locale={locale}
                  features={NESTED_GRID_FEATURES}
                  exportFilename="egms-organization-members"
                  viewHref={`/organizations/${id}/members/{id}`}
                  columns={[
                    t(locale, "common.user"),
                    t(locale, "orgs.roleCode"),
                    t(locale, "common.status"),
                  ]}
                  rowIds={memberRows.map((member) => member.id)}
                  rows={memberRows.map((member) => [
                    <span key={`${member.id}-name`} className="font-medium">
                      {memberName(member)}
                    </span>,
                    member.roleCode ? (
                      <span key={`${member.id}-role`} className="font-mono text-sm">
                        {member.roleCode}
                      </span>
                    ) : (
                      "—"
                    ),
                    <StatusBadge
                      key={`${member.id}-status`}
                      status={member.status}
                      locale={locale}
                    />,
                  ])}
                  searchValues={memberRows.map((member) =>
                    [
                      memberName(member),
                      member.user?.email,
                      member.roleCode,
                      member.userId,
                      member.status,
                    ]
                      .filter(Boolean)
                      .join(" "),
                  )}
                  sortValues={memberRows.map((member) => ({
                    user: memberName(member),
                    role: member.roleCode,
                    status: member.status,
                  }))}
                  empty={t(locale, "orgs.noMembers")}
                  create={{
                    label: t(locale, "orgs.invite"),
                    title: t(locale, "orgs.inviteMember"),
                    description: t(locale, "orgs.membersHint"),
                    form: (
                      <InviteMemberForm
                        locale={locale}
                        organizationId={id}
                        roles={assignableRoles.ok ? assignableRoles.data : null}
                        rolesError={assignableRoles.ok ? undefined : assignableRoles.error}
                      />
                    ),
                  }}
                />
              ) : (
                <SectionFailure locale={locale} error={members.error} />
              )}
            </DetailPanel>
          </>
        }
        aside={
          <LifecycleAside
            locale={locale}
            title={t(locale, "orgs.lifecycle")}
            description={t(locale, "orgs.lifecycleHint")}
            icon={<NavIcon name="refresh" />}
          >
            <OrgTimeline locale={locale} org={org} />
            {actions.submit ? (
              <WorkflowForm
                locale={locale}
                action={submitOrgAction.bind(null, id)}
                label={t(locale, "orgs.submit")}
                variant="ghost"
              />
            ) : null}
            {actions.submitKyc ? (
              <WorkflowForm
                locale={locale}
                action={submitKycAction.bind(null, id)}
                label={t(locale, "orgs.submitKyc")}
                variant="ghost"
              />
            ) : null}
            {actions.verifyKyc ? (
              <WorkflowForm
                locale={locale}
                action={verifyKycAction.bind(null, id)}
                label={t(locale, "orgs.verifyKyc")}
                needsReason
              />
            ) : null}
            {actions.rejectKyc ? (
              <WorkflowForm
                locale={locale}
                action={rejectKycAction.bind(null, id)}
                label={t(locale, "orgs.rejectKyc")}
                variant="danger"
                needsReason
              />
            ) : null}
            {actions.approve ? (
              <WorkflowForm
                locale={locale}
                action={approveOrgAction.bind(null, id)}
                label={t(locale, "orgs.approve")}
              />
            ) : null}
            {actions.suspend ? (
              <WorkflowForm
                locale={locale}
                action={suspendOrgAction.bind(null, id)}
                label={t(locale, "orgs.suspend")}
                variant="danger"
                appearance="outline"
                needsReason
              />
            ) : null}
            {actions.reactivate ? (
              <WorkflowForm
                locale={locale}
                action={reactivateOrgAction.bind(null, id)}
                label={t(locale, "orgs.reactivate")}
                variant="ghost"
              />
            ) : null}
            {actions.close ? (
              <WorkflowForm
                locale={locale}
                action={closeOrgAction.bind(null, id)}
                label={t(locale, "orgs.close")}
                variant="danger"
                needsReason
              />
            ) : null}
          </LifecycleAside>
        }
      />
    </>
  );
}
