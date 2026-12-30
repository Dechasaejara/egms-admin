import Link from "next/link";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
  DetailSummaryStrip,
  DetailTabTableCard,
  lifecycleFormClass,
} from "@dechasaejara/react";
import { Suspense } from "react";
import {
  activateUserAction,
  deleteUserAction,
  linkKeycloakIdentityAction,
  resetUserPasswordAction,
  revokeSessionsAction,
  suspendUserAction,
  unlockUserLoginAction,
} from "@/features/users/actions";
import type { AuthUser } from "@/lib/api/types";
import { displayName, profileIsFieldOfficer } from "@/lib/auth/permissions";
import {
  AssignUserRoleForm,
  type UserRoleOption,
} from "@/features/users/forms/AssignUserRoleForm";
import { EditUserRoleForm } from "@/features/users/forms/EditUserRoleForm";
import type { UserDetailModel } from "@/features/users/api";
import { accountProviderLabel } from "@/features/users/schemas";

import { OfficerReaderSection } from "@/features/officer-devices/components/OfficerReaderSection";
import { DataGrid } from "@/components/ui/DataGrid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";

import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { Button } from "@/components/ui/Button";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { CardSkeleton, SectionFailure } from "@/components/ui/QueryState";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { titleCase, formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import type { AssignedRole } from "@/features/users/user-roles";
import {
  canLinkIdentityAccount,
  canResetUserPassword,
  canShowUserActivate,
  canShowUserSuspend,
  canUnlockUserLogin,
  isIdentityProviderLinked,
  isUserLoginLocked,
  userAccountProvider,
  userStatusCode,
} from "@/features/account/user-account";

function recordsLabel(locale: Locale, count: number) {
  return t(locale, "common.recordsShown", { count: String(count) });
}

function sessionCount(sessions: UserDetailModel["sessions"]) {
  return sessions.ok ? sessions.data.length : "—";
}

function UserRolesPanel({
  locale,
  userId,
  canManage,
  admin, // pragma: allowlist secret
  catalog,
  roleRows,
  assignRoleOptions,
  roleOptionsById,
  orgRows,
}: {
  locale: Locale;
  userId: string;
  canManage: boolean;
  admin: boolean; // pragma: allowlist secret
  catalog: UserDetailModel["catalog"];
  roleRows: AssignedRole[];
  assignRoleOptions: UserRoleOption[];
  roleOptionsById: Map<string, UserRoleOption>;
  orgRows: UserDetailModel["orgRows"];
}) {
  return (
    <DetailTabTableCard
      id="user-roles"
      title={t(locale, "users.roles")}
      description={t(locale, "users.editRoleBody")}
      tabIcon="shield"
      recordsLabel={recordsLabel(locale, roleRows.length)}
    >
      {admin && catalog && !catalog.ok ? ( // pragma: allowlist secret
        <SectionFailure locale={locale} error={catalog.error} />
      ) : null}
      <DataGrid
        locale={locale}
        features={{
          ...NESTED_GRID_FEATURES,
          edit: canManage,
        }}
        mobilePrimaryColumnId="name"
        exportFilename="egms-user-roles"
        viewHref={`/users/${userId}/roles/{id}`}
        rowIds={roleRows.map((role) => role.id)}
        columns={[
          { id: "code", label: t(locale, "common.code") },
          { id: "name", label: t(locale, "common.name") },
        ]}
        create={
          canManage && assignRoleOptions.length > 0
            ? {
                label: t(locale, "users.assignRole"),
                title: t(locale, "users.assignRole"),
                description: t(locale, "users.editRoleBody"),
                form: (
                  <AssignUserRoleForm
                    locale={locale}
                    userId={userId}
                    roles={assignRoleOptions}
                    organizations={orgRows}
                  />
                ),
              }
            : undefined
        }
        edit={
          canManage
            ? {
                title: t(locale, "users.editRoleTitle"),
                description: t(locale, "users.editRoleBody"),
                forms: Object.fromEntries(
                  roleRows.map((role) => {
                    const current = roleOptionsById.get(role.id);
                    const editOptions = [
                      ...(current ? [current] : []),
                      ...assignRoleOptions.filter((item) => item.id !== role.id),
                    ];
                    return [
                      role.id,
                      <EditUserRoleForm
                        key={role.id}
                        locale={locale}
                        userId={userId}
                        roleId={role.id}
                        organizationId={role.organizationId}
                        roles={editOptions}
                        organizations={orgRows}
                      />,
                    ];
                  }),
                ),
              }
            : undefined
        }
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
        empty={
          canManage && assignRoleOptions.length === 0 && roleRows.length === 0
            ? t(locale, "users.emptyAssignableRoles")
            : t(locale, "users.emptyRoles")
        }
      />
    </DetailTabTableCard>
  );
}

function UserSessionsPanel({
  locale,
  userId,
  sessions,
}: {
  locale: Locale;
  userId: string;
  sessions: UserDetailModel["sessions"];
}) {
  const rows = sessions.ok ? sessions.data : [];
  return (
    <DetailTabTableCard
      id="user-sessions"
      title={t(locale, "users.devicesTitle")}
      description={t(locale, "users.devicesBody")}
      tabIcon="refresh"
      recordsLabel={sessions.ok ? recordsLabel(locale, rows.length) : undefined}
    >
      {sessions.ok ? (
        <DataGrid
          locale={locale}
          features={NESTED_GRID_FEATURES}
          exportFilename="egms-user-sessions"
          viewHref={`/users/${userId}/sessions/{id}`}
          rowIds={rows.map((item) => item.id)}
          columns={[
            { id: "session", label: t(locale, "users.session") },
            { id: "address", label: t(locale, "common.address") },
            { id: "created", label: t(locale, "common.created") },
          ]}
          rows={rows.map((item) => [
            item.deviceName ?? item.id.slice(0, 8),
            item.ipAddress ?? "—",
            formatDate(item.createdAt, locale),
          ])}
          searchValues={rows.map((item) =>
            [item.deviceName, item.ipAddress, item.id, item.createdAt]
              .filter(Boolean)
              .join(" "),
          )}
          sortValues={rows.map((item) => ({
            session: item.deviceName ?? item.id,
            address: item.ipAddress,
            created: item.createdAt,
          }))}
          empty={t(locale, "users.noSessions")}
        />
      ) : (
        <SectionFailure locale={locale} error={sessions.error} />
      )}
    </DetailTabTableCard>
  );
}

export function UserDetailView({
  locale,
  actor,
  userId,
  model,
}: {
  locale: Locale;
  actor: AuthUser;
  userId: string;
  model: UserDetailModel;
}) {
  const {
    profile,
    sessions,
    catalog,
    roleRows,
    assignRoleOptions,
    roleOptionsById,
    orgRows,
    canManage,
    admin, // pragma: allowlist secret
  } = model;

  const provider = userAccountProvider(profile);
  const loginLocked = isUserLoginLocked(profile);
  const showUnlock = canManage && canUnlockUserLogin(profile);
  const identityLinked = isIdentityProviderLinked(profile);
  const showLinkIdentity = canManage && canLinkIdentityAccount(profile);
  const showResetPassword = canManage && canResetUserPassword(profile);
  const showActivate = canManage && canShowUserActivate(profile);
  const showSuspend = canManage && canShowUserSuspend(profile);
  const isDeactivated = userStatusCode(profile) === "DEACTIVATED";
  const name = displayName(profile);
  const entityCode = profile.username?.trim() || userId.slice(0, 8);
  const membershipCount = profile.organizations?.length ?? 0;

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/users"
        parentLabel={t(locale, "users.title")}
        currentLabel={name}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="users"
        ariaLabel={t(locale, "common.entitySummary")}
        title={name}
        subtitle={profile.email}
        status={profile.status}
        meta={[
          {
            id: "username",
            label: t(locale, "common.username"),
            value: profile.username,
            icon: "uid",
            mono: true,
          },
          {
            id: "email",
            label: t(locale, "common.email"),
            value: profile.email,
            icon: "mail",
          },
          {
            id: "type",
            label: t(locale, "common.userType"),
            value: titleCase(profile.userType),
            icon: "users",
          },
          {
            id: "provider",
            label: t(locale, "users.accountProvider"),
            value: accountProviderLabel(locale, provider),
            icon: "shield",
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "roles",
            label: t(locale, "users.roles"),
            value: roleRows.length,
            tone: "primary",
            icon: "shield",
            tabId: "user-roles",
          },
          {
            id: "sessions",
            label: t(locale, "users.sessions"),
            value: sessionCount(sessions),
            tone: "blue",
            icon: "refresh",
            tabId: "user-sessions",
          },
          {
            id: "memberships",
            label: t(locale, "users.memberships"),
            value: membershipCount,
            tone: "teal",
            icon: "org",
            tabId: "user-memberships",
          },
        ]}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="user-overview"
              title={t(locale, "detail.profile")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewSplit
                overview={
                  <DetailOverviewCard
                    title={t(locale, "detail.profile")}
                    description={t(locale, "users.description")}
                    icon="users"
                  >
                    <DetailFieldGrid>
                      <DetailField
                        icon="uid"
                        label={t(locale, "common.username")}
                        value={profile.username}
                        mono
                      />
                      <DetailField
                        icon="mail"
                        label={t(locale, "common.email")}
                        value={profile.email}
                      />
                      <DetailField
                        label={t(locale, "common.userType")}
                        value={titleCase(profile.userType)}
                      />
                      <DetailField
                        label={t(locale, "common.firstName")}
                        value={profile.firstName}
                      />
                      <DetailField
                        label={t(locale, "common.lastName")}
                        value={profile.lastName}
                      />
                    </DetailFieldGrid>
                  </DetailOverviewCard>
                }
                lifecycle={
                  <DetailLifecyclePanel
                    locale={locale}
                    title={t(locale, "users.lifecycle")}
                    description={
                      isDeactivated
                        ? t(locale, "users.deactivatedHint")
                        : t(locale, "common.lifecycleHint")
                    }
                    status={profile.status}
                    statusMessage={
                      <>
                        {t(locale, "common.statusCurrently")}{" "}
                        <strong>{titleCase(profile.status ?? "")}</strong>
                      </>
                    }
                  >
                    {canManage ? (
                      <>
                        {showActivate ? (
                          <WorkflowForm
                            locale={locale}
                            action={activateUserAction.bind(null, userId)}
                            label={
                              userStatusCode(profile) === "INVITED"
                                ? t(locale, "users.activateInvited")
                                : t(locale, "common.activate")
                            }
                            variant="ghost"
                          />
                        ) : null}
                        {showSuspend ? (
                          <WorkflowForm
                            locale={locale}
                            action={suspendUserAction.bind(null, userId)}
                            label={t(locale, "actions.suspend")}
                            variant="danger"
                          />
                        ) : null}
                        {showResetPassword ? (
                          <ConfirmForm
                            locale={locale}
                            action={resetUserPasswordAction.bind(null, userId)}
                            className={lifecycleFormClass}
                            confirmLabel={t(locale, "users.resetPasswordConfirm")}
                            confirmHint={t(locale, "users.resetPasswordConfirmHint")}
                          >
                            <Button type="submit" variant="secondary" layout="full">
                              {t(locale, "users.resetPassword")}
                            </Button>
                          </ConfirmForm>
                        ) : null}
                        {!isDeactivated ? (
                          <MutationForm
                            locale={locale}
                            action={revokeSessionsAction.bind(null, userId)}
                            className={lifecycleFormClass}
                          >
                            <SubmitButton locale={locale} variant="ghost">
                              {t(locale, "users.revokeSessions")}
                            </SubmitButton>
                          </MutationForm>
                        ) : null}
                        <ConfirmForm
                          locale={locale}
                          action={deleteUserAction.bind(null, userId)}
                          className={lifecycleFormClass}
                        >
                          <Button type="submit" variant="danger" layout="full">
                            {t(locale, "users.delete")}
                          </Button>
                        </ConfirmForm>
                      </>
                    ) : null}
                  </DetailLifecyclePanel>
                }
              />
            </DetailPanel>

            <DetailPanel
              id="user-security"
              title={t(locale, "users.security")}
              tabIcon="shield"
            >
              <div className="access-security-summary">
                <span className="access-security-pill">
                  {accountProviderLabel(locale, provider)}
                </span>
                <span
                  className={`access-security-pill${loginLocked ? " is-locked" : " is-ok"}`}
                >
                  {loginLocked
                    ? t(locale, "users.loginLocked")
                    : t(locale, "users.loginUnlocked")}
                </span>
                <span
                  className={`access-security-pill${identityLinked ? " is-ok" : ""}`}
                >
                  {identityLinked
                    ? t(locale, "users.identityLinked")
                    : t(locale, "users.identityNotLinked")}
                </span>
              </div>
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
                {identityLinked && profile.externalSubject ? (
                  <DetailField
                    label={t(locale, "users.identitySubject")}
                    value={profile.externalSubject}
                    mono
                  />
                ) : null}
              </DetailFieldGrid>
              {provider === "OIDC" ? (
                <p className="access-security-note">{t(locale, "users.oidcSignInHint")}</p>
              ) : null}
              {showUnlock ? (
                <MutationForm
                  locale={locale}
                  action={unlockUserLoginAction.bind(null, userId)}
                  className="mt-4 access-secure-action"
                >
                  <p className="mb-3 text-sm text-muted">
                    {provider === "OIDC"
                      ? t(locale, "users.unlockLoginHintOidc")
                      : t(locale, "users.unlockLoginHintLocal")}
                  </p>
                  <SubmitButton locale={locale} variant="secondary">
                    {t(locale, "users.unlockLogin")}
                  </SubmitButton>
                </MutationForm>
              ) : null}
              {showLinkIdentity ? (
                <MutationForm
                  locale={locale}
                  action={linkKeycloakIdentityAction.bind(null, userId)}
                  className="mt-4 access-secure-action"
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
              <Suspense fallback={<CardSkeleton />}>
                <OfficerReaderSection locale={locale} actor={actor} officer={profile} />
              </Suspense>
            ) : null}

            <DetailTabTableCard
              id="user-memberships"
              title={t(locale, "users.memberships")}
              tabIcon="org"
              recordsLabel={
                membershipCount > 0
                  ? recordsLabel(locale, membershipCount)
                  : undefined
              }
            >
              {profile.organizations && profile.organizations.length > 0 ? (
                <DataGrid
                  locale={locale}
                  features={NESTED_GRID_FEATURES}
                  exportFilename="egms-user-memberships"
                  viewHref="/organizations/{id}"
                  rowIds={profile.organizations.map(
                    (row) => row.organizationId ?? row.id,
                  )}
                  columns={[
                    { id: "org", label: t(locale, "users.membershipOrg") },
                  ]}
                  rows={profile.organizations.map((row) => [
                    row.name?.trim() ||
                      row.organizationId ||
                      row.id,
                  ])}
                  searchValues={profile.organizations.map((row) =>
                    [row.name, row.organizationId, row.id].filter(Boolean).join(" "),
                  )}
                  empty={t(locale, "users.membershipsEmpty")}
                />
              ) : (
                <p className="text-sm text-muted">{t(locale, "users.membershipsEmpty")}</p>
              )}
            </DetailTabTableCard>

            <UserRolesPanel
              locale={locale}
              userId={userId}
              canManage={canManage}
              admin={admin} // pragma: allowlist secret
              catalog={catalog}
              roleRows={roleRows}
              assignRoleOptions={assignRoleOptions}
              roleOptionsById={roleOptionsById}
              orgRows={orgRows}
            />

            <UserSessionsPanel locale={locale} userId={userId} sessions={sessions} />
          </>
        }
      />
    </>
  );
}
