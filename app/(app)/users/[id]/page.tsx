import {
  activateUserAction,
  assignRolesAction,
  deleteUserAction,
  removeRoleAction,
  revokeSessionsAction,
  suspendUserAction,
} from "@/lib/actions/users";
import { listAdminRoles } from "@/lib/api/admin";
import { getUser, listUserSessions } from "@/lib/api/users";
import { displayName, hasAdminSystem, roleCodes } from "@/lib/auth/permissions";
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
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { Button } from "@/components/ui/Button";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageStat } from "@/components/ui/PageSection";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { titleCase } from "@/lib/format";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query, queryRecord } from "@/lib/query";

export default async function UserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { user: actor } = await requireSession();
  const admin = hasAdminSystem(actor);
  const { id } = await params;
  const user = await queryRecord((token) => getUser(token, id));
  if (!user.ok) {
    return <PageFailure locale={locale} error={user.error} />;
  }
  const sessions = await query((token) => listUserSessions(token, id));
  const catalog = admin ? await query((token) => listAdminRoles(token)) : null;
  const roles = roleCodes(user.data);
  const assignedIds = new Set(
    (user.data.roles ?? []).map((role) => (typeof role === "string" ? role : role.id)),
  );
  const assignedCodes = new Set(roles);
  const profile = user.data;

  return (
    <>
      <PageHeader
        locale={locale}
        title={displayName(profile)}
        description={profile.email}
        status={profile.status}
      />

      <DetailSummary>
        <PageStat label={t(locale, "common.userType")} value={titleCase(profile.userType)} />
        <PageStat label={t(locale, "common.firstName")} value={profile.firstName ?? "—"} />
        <PageStat label={t(locale, "common.lastName")} value={profile.lastName ?? "—"} />
        <PageStat label={t(locale, "common.email")} value={profile.email ?? "—"} />
      </DetailSummary>

      <DetailLayout
        main={
          <>
            <DetailPanel
              title={t(locale, "users.roles")}
              description={t(locale, "users.roles")}
            >
              {roles.length ? (
                <RecordList>
                  {roles.map((role) => (
                    <RecordRow
                      key={role}
                      title={role}
                      actions={
                        <MutationForm locale={locale} action={removeRoleAction.bind(null, id, role)}>
                          <SubmitButton locale={locale} variant="ghost">
                            {t(locale, "common.remove")}
                          </SubmitButton>
                        </MutationForm>
                      }
                    />
                  ))}
                </RecordList>
              ) : (
                <p className="detail-empty">{t(locale, "users.roles")}</p>
              )}

              <DetailSubpanel title={t(locale, "common.assign")}>
                {admin && catalog && !catalog.ok ? (
                  <SectionFailure locale={locale} error={catalog.error} />
                ) : null}
                <MutationForm
                  action={assignRolesAction.bind(null, id)}
                  locale={locale}
                  className="page-form-grid"
                >
                  {admin && catalog?.ok ? (
                    <fieldset className="page-form-grid-span-2 space-y-2">
                      <legend className="label">{t(locale, "users.roles")}</legend>
                      {catalog.data.map((role) => (
                        <label
                          key={role.id}
                          className="flex min-h-[var(--touch)] items-center gap-3 border-b border-hairline py-2 last:border-0"
                        >
                          <input
                            type="checkbox"
                            name="roleIds"
                            value={role.id}
                            defaultChecked={assignedIds.has(role.id) || assignedCodes.has(role.code)}
                          />
                          <span>
                            <span className="font-medium">{role.name}</span>
                            <span className="ml-2 font-mono text-xs text-muted">{role.code}</span>
                          </span>
                        </label>
                      ))}
                    </fieldset>
                  ) : (
                    <Field label={t(locale, "users.roleIds")}>
                      <input className="field" name="roleIds" required />
                    </Field>
                  )}
                  <SubmitButton locale={locale} className="page-form-grid-span-2 sm:w-fit">
                    {t(locale, "common.assign")}
                  </SubmitButton>
                </MutationForm>
              </DetailSubpanel>
            </DetailPanel>

            <DetailPanel title={t(locale, "users.sessions")}>
              {sessions.ok ? (
                sessions.data.length ? (
                  <RecordList>
                    {sessions.data.map((item) => (
                      <RecordRow
                        key={item.id}
                        title={item.deviceName ?? item.id}
                        subtitle={item.ipAddress ?? undefined}
                      />
                    ))}
                  </RecordList>
                ) : (
                  <p className="detail-empty">{t(locale, "users.noSessions")}</p>
                )
              ) : (
                <SectionFailure locale={locale} error={sessions.error} />
              )}
            </DetailPanel>
          </>
        }
        aside={
          <DetailPanel
            title={t(locale, "users.title")}
            className="detail-panel-aside"
          >
            <WorkflowStack>
              <WorkflowForm
                locale={locale}
                action={activateUserAction.bind(null, id)}
                label={t(locale, "common.activate")}
                variant="ghost"
              />
              <WorkflowForm
                locale={locale}
                action={suspendUserAction.bind(null, id)}
                label={t(locale, "actions.suspend")}
                variant="danger"
              />
              <MutationForm locale={locale} action={revokeSessionsAction.bind(null, id)}>
                <SubmitButton locale={locale} variant="ghost" layout="full">
                  {t(locale, "users.revokeSessions")}
                </SubmitButton>
              </MutationForm>
              <ConfirmForm locale={locale} action={deleteUserAction.bind(null, id)}>
                <Button type="submit" variant="danger" layout="full">
                  {t(locale, "users.delete")}
                </Button>
              </ConfirmForm>
            </WorkflowStack>

            <DetailFieldGrid>
              <DetailField label={t(locale, "common.username")} value={profile.username} mono />
              <DetailField
                label={t(locale, "common.userType")}
                value={titleCase(profile.userType)}
              />
            </DetailFieldGrid>
          </DetailPanel>
        }
      />
    </>
  );
}
