import {
  activateUserAction,
  assignRolesAction,
  deleteUserAction,
  linkKeycloakIdentityAction,
  removeRoleAction,
  revokeSessionsAction,
  suspendUserAction,
  unlockUserLoginAction,
} from "@/lib/actions/users";
import { listAdminRoles } from "@/lib/api/admin";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { getUser, listUserSessions } from "@/lib/api/users";
import {
  displayName,
  hasAdminSystem,
  canManageUsers,
  canReadUsers,
  profileIsFieldOfficer,
  roleCodes,
} from "@/lib/auth/permissions";
import { UserAssignRolesOrganizationField } from "@/components/forms/UserAssignRolesOrganizationField";
import { OfficerReaderSection } from "@/components/officer-devices/OfficerReaderSection";
import { Field } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
  DetailSubpanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside, lifecycleFormClass } from "@/components/ui/LifecycleAside";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { Button } from "@/components/ui/Button";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure, SectionFailure, ForbiddenState } from "@/components/ui/QueryState";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { titleCase, formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import { query, queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { assignedRoles } from "@/lib/user-roles";
import {
  canLinkIdentityAccount,
  canUnlockUserLogin,
  isIdentityProviderLinked,
  isUserLoginLocked,
  userAccountProvider,
} from "@/lib/user-account";

function accountProviderLabel(locale: Parameters<typeof t>[0], provider: string) {
  if (provider === "OIDC") return t(locale, "users.accountProviderOidc");
  return t(locale, "users.accountProviderLocal");
}

export default async function UserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user: actor } = session;
      if (!canReadUsers(actor)) {
    return <ForbiddenState locale={locale} />;
  }
  const admin = hasAdminSystem(actor);
  const canManage = canManageUsers(actor);
    const user = await queryRecord((token) => getUser(token, id));
  if (!user.ok) {
    return <PageFailure locale={locale} error={user.error} />;
  }
  const sessions = await query((token) => listUserSessions(token, id));
  const catalog = admin ? await query((token) => listAdminRoles(token)) : null;
  const organizations = canManage
    ? await query((token) => listOrganizationsForScopePicker(token))
    : null;
  const profile = user.data;
  const roleRows = assignedRoles(profile, catalog?.ok ? catalog.data : []);
  const assignedIds = new Set(
    (profile.roles ?? []).map((role) => (typeof role === "string" ? role : role.id)),
  );
  const assignedCodes = new Set(roleCodes(profile));
  const provider = userAccountProvider(profile);
  const loginLocked = isUserLoginLocked(profile);
  const showUnlock = canManage && canUnlockUserLogin(profile);
  const identityLinked = isIdentityProviderLinked(profile);
  const showLinkIdentity = canManage && canLinkIdentityAccount(profile);
  const unlockHintKey =
    provider === "OIDC" ? "users.unlockLoginHintOidc" : "users.unlockLoginHintLocal";

  return (
    <>
      <PageHeader
        locale={locale}
        title={displayName(profile)}
        description={profile.email}
        status={profile.status}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <DetailFieldGrid>
                <DetailField label={t(locale, "common.username")} value={profile.username} mono />
                <DetailField label={t(locale, "common.email")} value={profile.email} />
                <DetailField
                  label={t(locale, "common.userType")}
                  value={titleCase(profile.userType)}
                />
                <DetailField label={t(locale, "common.firstName")} value={profile.firstName} />
                <DetailField label={t(locale, "common.lastName")} value={profile.lastName} />
              </DetailFieldGrid>
            </DetailPanel>

            <DetailPanel title={t(locale, "users.security")}>
              <DetailFieldGrid>
                <DetailField
                  label={t(locale, "users.accountProvider")}
                  value={accountProviderLabel(locale, provider)}
                />
                <DetailField
                  label={t(locale, "users.failedLoginCount")}
                  value={String(profile.failedLoginCount ?? 0)}
                />
                <DetailField
                  label={t(locale, "users.lockedUntil")}
                  value={
                    profile.lockedUntil
                      ? formatDate(profile.lockedUntil, locale)
                      : "—"
                  }
                />
                <DetailField
                  label={t(locale, "users.loginLock")}
                  value={
                    loginLocked
                      ? t(locale, "users.loginLocked")
                      : t(locale, "users.loginUnlocked")
                  }
                />
                <DetailField
                  label={t(locale, "users.identityLink")}
                  value={
                    identityLinked
                      ? t(locale, "users.identityLinked")
                      : t(locale, "users.identityNotLinked")
                  }
                />
                {identityLinked && profile.externalSubject ? (
                  <DetailField
                    label={t(locale, "users.identitySubject")}
                    value={profile.externalSubject}
                    mono
                  />
                ) : null}
              </DetailFieldGrid>
              {provider === "OIDC" ? (
                <p className="mt-4 text-sm text-muted">{t(locale, "users.oidcSignInHint")}</p>
              ) : null}
              {showUnlock ? (
                <MutationForm
                  locale={locale}
                  action={unlockUserLoginAction.bind(null, id)}
                  className="mt-4"
                >
                  <p className="mb-3 text-sm text-muted">{t(locale, unlockHintKey)}</p>
                  <SubmitButton locale={locale} variant="ghost">
                    {t(locale, "users.unlockLogin")}
                  </SubmitButton>
                </MutationForm>
              ) : null}
              {showLinkIdentity ? (
                <MutationForm
                  locale={locale}
                  action={linkKeycloakIdentityAction.bind(null, id)}
                  className="mt-4"
                >
                  <p className="mb-3 text-sm text-muted">
                    {t(locale, "users.linkIdentityHint")}
                  </p>
                  <SubmitButton locale={locale} variant="ghost">
                    {t(locale, "users.linkIdentity")}
                  </SubmitButton>
                </MutationForm>
              ) : null}
            </DetailPanel>

            {profileIsFieldOfficer(profile) ? (
              <OfficerReaderSection locale={locale} actor={actor} officer={profile} />
            ) : null}

            <DetailPanel title={t(locale, "users.roles")}>
              <DataGrid
                locale={locale}
                features={NESTED_GRID_FEATURES}
                exportFilename="egms-user-roles"
                viewHref={`/users/${id}/roles/{id}`}
                rowIds={roleRows.map((role) => role.id)}
                columns={[
                  t(locale, "common.code"),
                  t(locale, "common.name"),
                ]}
                rows={roleRows.map((role) => [
                  <span key={`${role.id}-code`} className="font-mono font-medium">
                    {role.code}
                  </span>,
                  role.name,
                ])}
                searchValues={roleRows.map((role) => [role.code, role.name].join(" "))}
                sortValues={roleRows.map((role) => ({
                  code: role.code,
                  name: role.name,
                }))}
                empty={t(locale, "users.emptyRoles")}
              />

              {canManage ? (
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
                      <fieldset className="page-form-grid-span-2 stack-rows space-y-0">
                        <legend className="label">{t(locale, "users.roles")}</legend>
                        {catalog.data.map((role) => (
                          <label
                            key={role.id}
                            className="stack-row flex min-h-[var(--touch)] items-center gap-3 py-2"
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
                    {organizations?.ok ? (
                      <UserAssignRolesOrganizationField
                        locale={locale}
                        organizations={organizations.data}
                      />
                    ) : null}
                    <SubmitButton locale={locale} className="page-form-grid-span-2 sm:w-fit">
                      {t(locale, "common.assign")}
                    </SubmitButton>
                  </MutationForm>
                </DetailSubpanel>
              ) : null}
            </DetailPanel>

            <DetailPanel title={t(locale, "users.sessions")}>
              {sessions.ok ? (
                <DataGrid
                  locale={locale}
                  features={NESTED_GRID_FEATURES}
                  exportFilename="egms-user-sessions"
                  viewHref={`/users/${id}/sessions/{id}`}
                  rowIds={sessions.data.map((item) => item.id)}
                  columns={[
                    t(locale, "users.session"),
                    t(locale, "common.address"),
                    t(locale, "common.created"),
                  ]}
                  rows={sessions.data.map((item) => [
                    item.deviceName ?? item.id.slice(0, 8),
                    item.ipAddress ?? "—",
                    formatDate(item.createdAt, locale),
                  ])}
                  searchValues={sessions.data.map((item) =>
                    [item.deviceName, item.ipAddress, item.id, item.createdAt]
                      .filter(Boolean)
                      .join(" "),
                  )}
                  sortValues={sessions.data.map((item) => ({
                    session: item.deviceName ?? item.id,
                    address: item.ipAddress,
                    created: item.createdAt,
                  }))}
                  empty={t(locale, "users.noSessions")}
                />
              ) : (
                <SectionFailure locale={locale} error={sessions.error} />
              )}
            </DetailPanel>
          </>
        }
        aside={
          canManage ? (
            <LifecycleAside
              locale={locale}
              title={t(locale, "users.lifecycle")}
              description={t(locale, "common.lifecycleHint")}
            >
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
              <MutationForm
                locale={locale}
                action={revokeSessionsAction.bind(null, id)}
                className={lifecycleFormClass}
              >
                <SubmitButton locale={locale} variant="ghost">
                  {t(locale, "users.revokeSessions")}
                </SubmitButton>
              </MutationForm>
              <ConfirmForm
                locale={locale}
                action={deleteUserAction.bind(null, id)}
                className={lifecycleFormClass}
              >
                <Button type="submit" variant="danger" layout="full">
                  {t(locale, "users.delete")}
                </Button>
              </ConfirmForm>
            </LifecycleAside>
          ) : null
        }
      />
    </>
  );
}
