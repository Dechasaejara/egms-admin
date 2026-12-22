import Link from "next/link";
import { PrimaryActions } from "@dechasaejara/react";
import {
  approveOrgAction,
  closeOrgAction,
  reactivateOrgAction,
  rejectKycAction,
  submitKycAction,
  submitOrgAction,
  suspendOrgAction,
  verifyKycAction,
} from "@/features/organizations/actions";
import type { AuthUser } from "@/lib/api/types";
import { canManageOrganizationMembers } from "@/lib/auth/permissions";
import { InviteMemberForm } from "@/features/organizations/forms/InviteMemberForm";
import { OrgEditButton } from "@/features/organizations/forms/OrgEditButton";
import type { OrganizationDetailModel } from "@/features/organizations/load-organization-detail";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
  DetailSummaryStrip,
  DetailTabTableCard,
} from "@/components/ds-next";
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
import { SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import type { Organization } from "@/lib/api/types";
import { titleCase } from "@/lib/format";
import { isManufacturerOrg } from "@/lib/org-type";
import { t, type Locale } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import { normalizeStatus, orgActions } from "@/features/workflows/workflow";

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

function nestedCount(result: { ok: true; data: unknown[] } | { ok: false }) {
  return result.ok ? result.data.length : "—";
}

function recordsLabel(locale: Locale, count: number) {
  return t(locale, "common.recordsShown", { count: String(count) });
}

function OrgLifecycleActions({
  locale,
  id,
  org,
  canUpdate,
  canApprove,
}: {
  locale: Locale;
  id: string;
  org: Organization;
  canUpdate: boolean;
  canApprove: boolean;
}) {
  const actions = orgActions(org.status, org.kycStatus);
  return (
    <>
      {canUpdate && actions.submit ? (
        <WorkflowForm
          locale={locale}
          action={submitOrgAction.bind(null, id)}
          label={t(locale, "orgs.submit")}
          variant="ghost"
        />
      ) : null}
      {canUpdate && actions.submitKyc ? (
        <WorkflowForm
          locale={locale}
          action={submitKycAction.bind(null, id)}
          label={t(locale, "orgs.submitKyc")}
          variant="ghost"
        />
      ) : null}
      {canApprove && actions.verifyKyc ? (
        <WorkflowForm
          locale={locale}
          action={verifyKycAction.bind(null, id)}
          label={t(locale, "orgs.verifyKyc")}
          needsReason
        />
      ) : null}
      {canApprove && actions.rejectKyc ? (
        <WorkflowForm
          locale={locale}
          action={rejectKycAction.bind(null, id)}
          label={t(locale, "orgs.rejectKyc")}
          variant="danger"
          needsReason
        />
      ) : null}
      {canApprove && actions.approve ? (
        <WorkflowForm
          locale={locale}
          action={approveOrgAction.bind(null, id)}
          label={t(locale, "orgs.approve")}
        />
      ) : null}
      {canApprove && actions.suspend ? (
        <WorkflowForm
          locale={locale}
          action={suspendOrgAction.bind(null, id)}
          label={t(locale, "orgs.suspend")}
          variant="danger"
          appearance="outline"
          reasonField={false}
        />
      ) : null}
      {canApprove && actions.reactivate ? (
        <WorkflowForm
          locale={locale}
          action={reactivateOrgAction.bind(null, id)}
          label={t(locale, "orgs.reactivate")}
          variant="ghost"
        />
      ) : null}
      {canApprove && actions.close ? (
        <WorkflowForm
          locale={locale}
          action={closeOrgAction.bind(null, id)}
          label={t(locale, "orgs.close")}
          variant="danger"
          reasonField={false}
        />
      ) : null}
    </>
  );
}

export function OrganizationDetailView({
  locale,
  actor,
  organizationId,
  model,
}: {
  locale: Locale;
  actor: AuthUser;
  organizationId: string;
  model: OrganizationDetailModel;
}) {
  const {
    org,
    members,
    assignableRoles,
    facilities,
    products,
    applications,
    licenses,
    canUpdate,
    canApprove,
  } = model;
  const id = organizationId || org.id;
  const memberRows = members.ok ? members.data : [];
  const facilityRows = facilities.ok ? facilities.data : [];
  const productRows = products.ok ? products.data : [];
  const applicationRows = applications.ok ? applications.data : [];
  const licenseRows = licenses.ok ? licenses.data : [];
  const canInvite = canManageOrganizationMembers(actor);
  const entityCode = org.organizationCode ?? id.slice(0, 8);
  const title =
    locale === "am"
      ? org.legalNameAm || org.legalNameEn
      : org.legalNameEn || org.legalNameAm;
  const subtitle =
    org.tradeNameEn || org.tradeNameAm
      ? locale === "am"
        ? org.tradeNameAm || org.tradeNameEn
        : org.tradeNameEn || org.tradeNameAm
      : undefined;
  const verified =
    normalizeStatus(org.kycStatus) === "VERIFIED" ||
    normalizeStatus(org.status) === "ACTIVE";

  return (
    <>
      <DetailBreadcrumbBar
        backHref="/organizations"
        parentLabel={t(locale, "orgs.title")}
        currentLabel={title}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="org"
        ariaLabel={t(locale, "common.entitySummary")}
        title={
          <BilingualName
            en={org.legalNameEn}
            am={org.legalNameAm}
            locale={locale}
          />
        }
        subtitle={subtitle}
        verified={verified}
        verifiedLabel={t(locale, "common.verified")}
        status={org.status}
        actions={
          canUpdate ? (
            <OrgEditButton locale={locale} organization={org} />
          ) : undefined
        }
        meta={[
          {
            id: "code",
            label: t(locale, "common.organizationCode"),
            value: org.organizationCode,
            icon: "uid",
            mono: true,
          },
          {
            id: "tin",
            label: t(locale, "common.tin"),
            value: org.tin,
            icon: "record",
            mono: true,
          },
          {
            id: "type",
            label: t(locale, "common.organizationType"),
            value: titleCase(org.organizationType),
            icon: "org",
          },
          {
            id: "registration",
            label: t(locale, "orgs.registrationNumber"),
            value: org.registrationNumber || "—",
            icon: "audit",
            mono: Boolean(org.registrationNumber),
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "facilities",
            label: t(locale, "orgs.kpiFacilitiesCaption"),
            value: nestedCount(facilities),
            tone: "primary",
            icon: "facility",
            tabId: "org-facilities",
          },
          {
            id: "products",
            label: t(locale, "orgs.kpiProductsCaption"),
            value: nestedCount(products),
            tone: "blue",
            icon: "product",
            tabId: "org-products",
          },
          {
            id: "applications",
            label: t(locale, "orgs.kpiApplicationsCaption"),
            value: nestedCount(applications),
            tone: "gold",
            icon: "license",
            tabId: "org-applications",
          },
          {
            id: "licenses",
            label: t(locale, "orgs.kpiLicensesCaption"),
            value: nestedCount(licenses),
            tone: "teal",
            icon: "shield",
            tabId: "org-licenses",
          },
        ]}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="org-overview"
              title={t(locale, "orgs.overviewTitle")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewSplit
                overview={
                  <DetailOverviewCard
                    title={t(locale, "orgs.overviewTitle")}
                    description={t(locale, "orgs.overviewHint")}
                    icon="org"
                  >
                    <DetailFieldGrid>
                      <DetailField
                        icon="mail"
                        label={t(locale, "common.email")}
                        value={org.contactEmail}
                      />
                      <DetailField
                        icon="phone"
                        label={t(locale, "orgs.contactPhone")}
                        value={org.contactPhone}
                      />
                      <DetailField
                        icon="globe"
                        label={t(locale, "orgs.website")}
                        value={org.website}
                      />
                      <GeographyFields
                        locale={locale}
                        regionId={org.regionId}
                        zoneId={org.zoneId}
                        woredaId={org.woredaId}
                        kebeleId={org.kebeleId}
                      />
                    </DetailFieldGrid>
                  </DetailOverviewCard>
                }
                lifecycle={
                  <DetailLifecyclePanel
                    locale={locale}
                    title={t(locale, "orgs.lifecycle")}
                    description={t(locale, "orgs.lifecycleHint")}
                    steps={[
                      {
                        id: "registered",
                        label: t(locale, "orgs.stepRegistered"),
                        at: org.createdAt,
                      },
                      {
                        id: "verified",
                        label: t(locale, "orgs.stepVerified"),
                        at: org.kycVerifiedAt,
                      },
                      {
                        id: "approved",
                        label: t(locale, "orgs.stepApproved"),
                        at: org.approvedAt,
                      },
                    ]}
                    status={org.status}
                    statusMessage={
                      <>
                        {t(locale, "orgs.statusCurrently")}{" "}
                        <strong>{titleCase(org.status ?? "")}</strong>
                      </>
                    }
                  >
                    <OrgLifecycleActions
                      locale={locale}
                      id={id}
                      org={org}
                      canUpdate={canUpdate}
                      canApprove={canApprove}
                    />
                  </DetailLifecyclePanel>
                }
              />
            </DetailPanel>

            {isManufacturerOrg(org) ? (
              <DetailTabTableCard
                id="org-facilities"
                title={t(locale, "nav.facilities")}
                description={t(locale, "orgs.facilitiesHint")}
                tabIcon="facility"
                recordsLabel={
                  facilities.ok ? recordsLabel(locale, facilityRows.length) : undefined
                }
                actions={
                  <PrimaryActions>
                    <ButtonLink
                      href={`/facilities?organizationId=${id}`}
                      variant="secondary"
                      size="sm"
                    >
                      {t(locale, "orgs.viewAll")}
                    </ButtonLink>
                  </PrimaryActions>
                }
              >
                {facilities.ok ? (
                  <DataGrid
                    locale={locale}
                    features={NESTED_GRID_FEATURES}
                    exportFilename="egms-organization-facilities"
                    viewHref="/facilities/{id}"
                    columns={[
                      { id: "name", label: t(locale, "common.name"), sortable: true },
                      { id: "type", label: t(locale, "common.type"), sortable: true },
                      { id: "status", label: t(locale, "common.status"), sortable: true },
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
              </DetailTabTableCard>
            ) : null}

            <DetailTabTableCard
              id="org-products"
              title={t(locale, "nav.products")}
              description={t(locale, "orgs.productsHint")}
              tabIcon="product"
              recordsLabel={
                products.ok ? recordsLabel(locale, productRows.length) : undefined
              }
              actions={
                <PrimaryActions>
                  <ButtonLink
                    href={`/catalog?organizationId=${id}`}
                    variant="secondary"
                    size="sm"
                  >
                    {t(locale, "orgs.viewAll")}
                  </ButtonLink>
                </PrimaryActions>
              }
            >
              {products.ok ? (
                <DataGrid
                  locale={locale}
                  features={NESTED_GRID_FEATURES}
                  exportFilename="egms-organization-products"
                  viewHref="/catalog/{id}"
                  columns={[
                    { id: "product", label: t(locale, "common.product"), sortable: true },
                    { id: "brand", label: t(locale, "common.brand"), sortable: true },
                    {
                      id: "category",
                      label: t(locale, "catalog.goodsCategory"),
                      sortable: true,
                    },
                    { id: "status", label: t(locale, "common.status"), sortable: true },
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
                          className="ui-link"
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
            </DetailTabTableCard>

            <DetailTabTableCard
              id="org-applications"
              title={t(locale, "licenses.applications")}
              description={t(locale, "orgs.licensesHint")}
              tabIcon="license"
              recordsLabel={
                applications.ok
                  ? recordsLabel(locale, applicationRows.length)
                  : undefined
              }
              actions={
                <PrimaryActions>
                  <ButtonLink
                    href={`/licenses?organizationId=${id}`}
                    variant="secondary"
                    size="sm"
                  >
                    {t(locale, "orgs.viewAll")}
                  </ButtonLink>
                </PrimaryActions>
              }
            >
              {applications.ok ? (
                <DataGrid
                  locale={locale}
                  features={NESTED_GRID_FEATURES}
                  exportFilename="egms-organization-license-applications"
                  viewHref="/licenses/applications/{id}"
                  columns={[
                    {
                      id: "application",
                      label: t(locale, "common.application"),
                      sortable: true,
                    },
                    { id: "type", label: t(locale, "common.type"), sortable: true },
                    { id: "status", label: t(locale, "common.status"), sortable: true },
                  ]}
                  rowIds={applicationRows.map((item) => item.id)}
                  rows={applicationRows.map((item) => [
                    <span key={item.id} className="font-mono font-medium">
                      {item.id.slice(0, 8)}
                    </span>,
                    item.licenseType ?? "—",
                    <StatusBadge
                      key={`${item.id}-status`}
                      status={item.status}
                      locale={locale}
                    />,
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
            </DetailTabTableCard>

            <DetailTabTableCard
              id="org-licenses"
              title={t(locale, "licenses.issued")}
              tabIcon="shield"
              recordsLabel={
                licenses.ok ? recordsLabel(locale, licenseRows.length) : undefined
              }
            >
              {licenses.ok ? (
                <DataGrid
                  locale={locale}
                  features={NESTED_GRID_FEATURES}
                  exportFilename="egms-organization-licenses"
                  viewHref="/licenses/{id}"
                  columns={[
                    { id: "license", label: t(locale, "common.license"), sortable: true },
                    { id: "number", label: t(locale, "common.number"), sortable: true },
                    { id: "status", label: t(locale, "common.status"), sortable: true },
                  ]}
                  rowIds={licenseRows.map((item) => item.id)}
                  rows={licenseRows.map((item) => [
                    <span key={item.id} className="font-mono font-medium">
                      {item.licenseNumber ?? item.id.slice(0, 8)}
                    </span>,
                    item.licenseNumber ?? "—",
                    <StatusBadge
                      key={`${item.id}-status`}
                      status={item.status}
                      locale={locale}
                    />,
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
            </DetailTabTableCard>

            <DetailTabTableCard
              id="org-members"
              title={t(locale, "orgs.members")}
              description={t(locale, "orgs.membersHint")}
              tabIcon="users"
              recordsLabel={
                members.ok ? recordsLabel(locale, memberRows.length) : undefined
              }
            >
              {members.ok ? (
                <DataGrid
                  locale={locale}
                  features={NESTED_GRID_FEATURES}
                  exportFilename="egms-organization-members"
                  viewHref={`/organizations/${id}/members/{id}`}
                  columns={[
                    { id: "user", label: t(locale, "common.user"), sortable: true },
                    { id: "role", label: t(locale, "orgs.roleCode"), sortable: true },
                    { id: "status", label: t(locale, "common.status"), sortable: true },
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
                  create={
                    canInvite
                      ? {
                          label: t(locale, "orgs.invite"),
                          title: t(locale, "orgs.inviteMember"),
                          description: t(locale, "orgs.membersHint"),
                          form: (
                            <InviteMemberForm
                              locale={locale}
                              organizationId={id}
                              roles={assignableRoles.ok ? assignableRoles.data : null}
                              rolesError={
                                assignableRoles.ok ? undefined : assignableRoles.error
                              }
                            />
                          ),
                        }
                      : undefined
                  }
                />
              ) : (
                <SectionFailure locale={locale} error={members.error} />
              )}
            </DetailTabTableCard>
          </>
        }
      />
    </>
  );
}
