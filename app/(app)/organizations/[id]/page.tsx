import {
  activateMemberAction,
  approveOrgAction,
  closeOrgAction,
  inviteMemberAction,
  reactivateOrgAction,
  rejectKycAction,
  removeMemberAction,
  submitKycAction,
  submitOrgAction,
  suspendOrgAction,
  verifyKycAction,
} from "@/lib/actions/organizations";
import {
  getOrganization,
  listOrganizationMembers,
} from "@/lib/api/organizations";
import { BilingualName, Field } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { titleCase } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query, queryRecord } from "@/lib/query";
import { orgActions } from "@/lib/workflow";

const NESTED_GRID_FEATURES = {
  filters: true,
  sorting: true,
  pagination: true,
  selection: false,
  columnVisibility: false,
  density: false,
  export: false,
  copy: false,
  print: false,
  refresh: true,
  edit: false,
} as const;

function geoRef(id?: string) {
  return id ? id.slice(0, 8) : undefined;
}

function memberName(member: {
  user?: { firstName?: string; lastName?: string; email?: string };
  userId: string;
}) {
  const full = [member.user?.firstName, member.user?.lastName].filter(Boolean).join(" ");
  return full || member.user?.email || member.userId;
}

export default async function OrganizationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { id } = await params;
  const organization = await queryRecord((token) => getOrganization(token, id));
  if (!organization.ok) {
    return <PageFailure locale={locale} error={organization.error} />;
  }
  const members = await query((token) => listOrganizationMembers(token, id));
  const org = organization.data;
  const actions = orgActions(org.status);
  const memberRows = members.ok ? members.data : [];

  return (
    <>
      <PageHeader
        locale={locale}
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
        meta={
          <>
            <span className="font-mono">
              {t(locale, "common.tin")} {org.tin}
            </span>
            {org.registrationNumber ? (
              <span className="font-mono">
                {t(locale, "orgs.registrationNumber")} {org.registrationNumber}
              </span>
            ) : null}
          </>
        }
      />

      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <DetailFieldGrid>
                <DetailField
                  label={t(locale, "common.organizationType")}
                  value={titleCase(org.organizationType)}
                />
                <DetailField label={t(locale, "common.tin")} value={org.tin} mono />
                <DetailField
                  label={t(locale, "orgs.registrationNumber")}
                  value={org.registrationNumber}
                  mono
                />
                <DetailField label={t(locale, "common.contact")} value={org.contactEmail} />
                <DetailField label={t(locale, "orgs.contactPhone")} value={org.contactPhone} />
                <DetailField label={t(locale, "orgs.website")} value={org.website} />
                <DetailField label={t(locale, "common.region")} value={geoRef(org.regionId)} mono />
                <DetailField label={t(locale, "common.zone")} value={geoRef(org.zoneId)} mono />
                <DetailField label={t(locale, "common.woreda")} value={geoRef(org.woredaId)} mono />
                <DetailField label={t(locale, "common.kebele")} value={geoRef(org.kebeleId)} mono />
              </DetailFieldGrid>
            </DetailPanel>

            <DetailPanel
              title={t(locale, "orgs.members")}
              description={t(locale, "orgs.membersHint")}
            >
              {members.ok ? (
                <DataGrid
                  locale={locale}
                  features={NESTED_GRID_FEATURES}
                  initialPageSize={5}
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
                      <MutationForm
                        action={inviteMemberAction.bind(null, id)}
                        locale={locale}
                        className="page-form-grid"
                      >
                        <Field label={t(locale, "orgs.userId")}>
                          <input className="field font-mono" name="userId" required />
                        </Field>
                        <Field label={t(locale, "orgs.roleCode")}>
                          <input className="field font-mono" name="roleCode" required />
                        </Field>
                        <SubmitButton locale={locale} className="page-form-grid-span-2 sm:w-fit">
                          {t(locale, "orgs.invite")}
                        </SubmitButton>
                      </MutationForm>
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
          >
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
