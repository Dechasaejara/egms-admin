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
import { PageHeader } from "@/components/ui/PageHeader";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { Field } from "@/components/ui/Bilingual";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { titleCase } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query, queryRecord } from "@/lib/query";
import { orgActions } from "@/lib/workflow";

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
  const members = await query((token) =>
    listOrganizationMembers(token, id),
  );

  return (
    <div className="space-y-8">
      <PageHeader
        locale={locale}
        titleEn={organization.data.legalNameEn}
        titleAm={organization.data.legalNameAm}
        status={organization.data.status}
        meta={
          <span className="font-mono">
            {t(locale, "common.tin")} {organization.data.tin}
          </span>
        }
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Info label={t(locale, "common.type")} value={titleCase(organization.data.organizationType)} />
        <Info label={t(locale, "common.contact")} value={organization.data.contactEmail ?? "—"} />
      </div>

      <section className="card space-y-4 p-5">
        <h2 className="font-semibold">{t(locale, "orgs.lifecycle")}</h2>
        <div className="flex flex-wrap gap-4">
          {orgActions(organization.data.status).submit ? (
            <WorkflowForm locale={locale} action={submitOrgAction.bind(null, id)} label={t(locale, "orgs.submit")} variant="ghost" />
          ) : null}
          {orgActions(organization.data.status).submitKyc ? (
            <WorkflowForm locale={locale} action={submitKycAction.bind(null, id)} label={t(locale, "orgs.submitKyc")} variant="ghost" />
          ) : null}
          {orgActions(organization.data.status).verifyKyc ? (
            <WorkflowForm locale={locale} action={verifyKycAction.bind(null, id)} label={t(locale, "orgs.verifyKyc")} needsReason />
          ) : null}
          {orgActions(organization.data.status).rejectKyc ? (
            <WorkflowForm locale={locale} action={rejectKycAction.bind(null, id)} label={t(locale, "orgs.rejectKyc")} variant="danger" needsReason />
          ) : null}
          {orgActions(organization.data.status).approve ? (
            <WorkflowForm locale={locale} action={approveOrgAction.bind(null, id)} label={t(locale, "orgs.approve")} />
          ) : null}
          {orgActions(organization.data.status).suspend ? (
            <WorkflowForm locale={locale} action={suspendOrgAction.bind(null, id)} label={t(locale, "orgs.suspend")} variant="danger" needsReason />
          ) : null}
          {orgActions(organization.data.status).reactivate ? (
            <WorkflowForm locale={locale} action={reactivateOrgAction.bind(null, id)} label={t(locale, "orgs.reactivate")} variant="ghost" />
          ) : null}
          {orgActions(organization.data.status).close ? (
            <WorkflowForm locale={locale} action={closeOrgAction.bind(null, id)} label={t(locale, "orgs.close")} variant="danger" needsReason />
          ) : null}
        </div>
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="font-semibold">{t(locale, "orgs.members")}</h2>
        {members.ok ? (
          <ul className="divide-y divide-hairline text-sm">
            {members.data.map((member) => (
              <li key={member.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium">{member.user?.email ?? member.userId}</p>
                  <p className="text-xs text-muted">
                    {member.roleCode} · {member.status}
                  </p>
                </div>
                <div className="flex gap-2">
                  <MutationForm
                    locale={locale}
                    action={activateMemberAction.bind(null, id, member.id)}
                  >
                    <SubmitButton locale={locale} className="btn btn-ghost">
                      {t(locale, "common.activate")}
                    </SubmitButton>
                  </MutationForm>
                  <MutationForm
                    locale={locale}
                    action={removeMemberAction.bind(null, id, member.id)}
                  >
                    <SubmitButton locale={locale} className="btn btn-danger">
                      {t(locale, "common.remove")}
                    </SubmitButton>
                  </MutationForm>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <SectionFailure locale={locale} error={members.error} />
        )}
        <MutationForm
          action={inviteMemberAction.bind(null, id)}
          locale={locale}
          className="grid gap-3 sm:grid-cols-3"
        >
          <Field label={t(locale, "orgs.userId")}>
            <input className="field" name="userId" required />
          </Field>
          <Field label={t(locale, "orgs.roleCode")}>
            <input className="field" name="roleCode" required />
          </Field>
          <SubmitButton locale={locale}>{t(locale, "orgs.invite")}</SubmitButton>
        </MutationForm>
      </section>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4">
      <p className="label">{label}</p>
      <p className="font-medium text-ink">{value}</p>
    </div>
  );
}
