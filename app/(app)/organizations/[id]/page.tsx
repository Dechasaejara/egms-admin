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
import { Field } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
  DetailSubpanel,
  DetailSummary,
  RecordList,
  RecordRow,
  WorkflowStack,
} from "@/components/ui/DetailLayout";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageStat } from "@/components/ui/PageSection";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { titleCase } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query, queryRecord } from "@/lib/query";
import { orgActions } from "@/lib/workflow";

function geoRef(id?: string) {
  return id ? id.slice(0, 8) : undefined;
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

      <DetailSummary>
        <PageStat label={t(locale, "common.type")} value={titleCase(org.organizationType)} />
        <PageStat label={t(locale, "common.contact")} value={org.contactEmail ?? "—"} />
        <PageStat label={t(locale, "orgs.website")} value={org.website ?? "—"} />
        <PageStat label={t(locale, "orgs.contactPhone")} value={org.contactPhone ?? "—"} />
      </DetailSummary>

      <DetailLayout
        main={
          <DetailPanel
            title={t(locale, "orgs.members")}
            description={t(locale, "orgs.membersHint")}
          >
            {members.ok ? (
              members.data.length ? (
                <RecordList>
                  {members.data.map((member) => (
                    <RecordRow
                      key={member.id}
                      title={member.user?.email ?? member.userId}
                      subtitle={
                        member.user?.firstName || member.user?.lastName
                          ? [member.user.firstName, member.user.lastName]
                              .filter(Boolean)
                              .join(" ")
                          : undefined
                      }
                      meta={
                        <>
                          {member.roleCode ? (
                            <span className="font-mono text-xs">{member.roleCode}</span>
                          ) : null}
                          {member.status ? (
                            <StatusBadge status={member.status} locale={locale} />
                          ) : null}
                        </>
                      }
                      actions={
                        <>
                          <MutationForm
                            locale={locale}
                            action={activateMemberAction.bind(null, id, member.id)}
                          >
                            <SubmitButton locale={locale} variant="ghost">
                              {t(locale, "common.activate")}
                            </SubmitButton>
                          </MutationForm>
                          <MutationForm
                            locale={locale}
                            action={removeMemberAction.bind(null, id, member.id)}
                          >
                            <SubmitButton locale={locale} variant="danger">
                              {t(locale, "common.remove")}
                            </SubmitButton>
                          </MutationForm>
                        </>
                      }
                    />
                  ))}
                </RecordList>
              ) : (
                <p className="detail-empty">{t(locale, "orgs.noMembers")}</p>
              )
            ) : (
              <SectionFailure locale={locale} error={members.error} />
            )}

            <DetailSubpanel title={t(locale, "orgs.inviteMember")}>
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
            </DetailSubpanel>
          </DetailPanel>
        }
        aside={
          <>
            <DetailPanel
              title={t(locale, "orgs.lifecycle")}
              description={t(locale, "orgs.lifecycleHint")}
              className="detail-panel-aside"
            >
              <WorkflowStack>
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
              </WorkflowStack>
            </DetailPanel>

            <DetailPanel title={t(locale, "detail.registration")} className="detail-panel-aside">
              <DetailFieldGrid>
                <DetailField label={t(locale, "common.tin")} value={org.tin} mono />
                <DetailField
                  label={t(locale, "common.organizationType")}
                  value={titleCase(org.organizationType)}
                />
                <DetailField
                  label={t(locale, "orgs.registrationNumber")}
                  value={org.registrationNumber}
                  mono
                />
                <DetailField label={t(locale, "common.region")} value={geoRef(org.regionId)} mono />
                <DetailField label={t(locale, "common.zone")} value={geoRef(org.zoneId)} mono />
                <DetailField label={t(locale, "common.woreda")} value={geoRef(org.woredaId)} mono />
                <DetailField label={t(locale, "common.kebele")} value={geoRef(org.kebeleId)} mono />
              </DetailFieldGrid>
            </DetailPanel>
          </>
        }
      />
    </>
  );
}
