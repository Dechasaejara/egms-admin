import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { USER_TYPES } from "@/lib/api/types";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { listUsers } from "@/lib/api/users";
import { ACCOUNT_PROVIDERS } from "@/lib/user-account";
import { canReadUsers, displayName } from "@/lib/auth/permissions";
import { CreateUserForm } from "@/components/forms/CreateUserForm";
import { EditUserForm } from "@/components/forms/EditUserForm";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireSession } from "@/lib/dal";
import { titleCase } from "@/lib/format";
import { statusLabel, t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";
import { isUserLoginLocked, userAccountProvider } from "@/lib/user-account";

function accountProviderLabel(locale: Parameters<typeof t>[0], provider: string) {
  if (provider === "OIDC") return t(locale, "users.accountProviderOidc");
  return t(locale, "users.accountProviderLocal");
}

export default async function UsersPage() {
  const locale = await getLocale();
  const { user: actor } = await requireSession();
  if (!canReadUsers(actor)) {
    return <ForbiddenState locale={locale} />;
  }

  const [users, organizations] = await Promise.all([
    query((token) => listUsers(token)),
    query((token) => listOrganizationsForScopePicker(token)),
  ]);
  if (!users.ok) {
    return <PageFailure locale={locale} error={users.error} />;
  }

  const rows = users.data;
  const typeOptions = USER_TYPES.map((type) => titleCase(type));
  const providerOptions = ACCOUNT_PROVIDERS.map((provider) =>
    accountProviderLabel(locale, provider),
  );
  const lockOptions = [t(locale, "users.loginLocked"), t(locale, "users.loginUnlocked")].sort();
  const statusOptions = [
    ...new Set(
      rows
        .map((user) => (user.status ? statusLabel(locale, user.status) : ""))
        .filter(Boolean),
    ),
  ].sort();

  return (
    <>
      <PageHeader
        title={t(locale, "users.title")}
        description={t(locale, "users.description")}
        locale={locale}
        meta={
          <span>
            {t(locale, "grid.recordCount", { count: rows.length })}
          </span>
        }
      />
      <PageListShell>
        {!organizations.ok ? (
          <SectionFailure locale={locale} error={organizations.error} />
        ) : null}
        <DataGrid
          locale={locale}
          features={LIST_GRID_FEATURES}
          exportFilename="egms-users"
          create={{
            label: t(locale, "users.create"),
            title: t(locale, "users.create"),
            description: t(locale, "users.description"),
            form: (
              <CreateUserForm locale={locale} organizations={organizations} modal />
            ),
          }}
          edit={{
            title: t(locale, "users.editTitle"),
            description: t(locale, "users.editBody"),
            forms: Object.fromEntries(
              rows.map((user) => [
                user.id,
                <EditUserForm key={user.id} locale={locale} user={user} modal />,
              ]),
            ),
          }}
          rowIds={rows.map((user) => user.id)}
          viewHref="/users/{id}"
          searchValues={rows.map((user) =>
            [
              user.username,
              user.email,
              user.firstName,
              user.lastName,
              user.userType,
              user.status,
              userAccountProvider(user),
            ]
              .filter(Boolean)
              .join(" "),
          )}
          sortValues={rows.map((user) => ({
            user: displayName(user),
            type: user.userType,
            provider: userAccountProvider(user),
            loginLock: isUserLoginLocked(user)
              ? t(locale, "users.loginLocked")
              : t(locale, "users.loginUnlocked"),
            status: user.status ?? "",
          }))}
          columns={[
            { id: "user", label: t(locale, "common.user") },
            {
              id: "type",
              label: t(locale, "common.type"),
              filterable: true,
              filter: "select",
              filterOptions: typeOptions,
            },
            {
              id: "provider",
              label: t(locale, "users.accountProvider"),
              filterable: true,
              filter: "select",
              filterOptions: providerOptions,
            },
            {
              id: "loginLock",
              label: t(locale, "users.loginLock"),
              filterable: true,
              filter: "select",
              filterOptions: lockOptions,
            },
            {
              id: "status",
              label: t(locale, "common.status"),
              filterable: true,
              filter: "select",
              filterOptions: statusOptions,
            },
          ]}
          empty={t(locale, "users.empty")}
          rows={rows.map((user) => [
            <span key={user.id} className="font-medium">
              {displayName(user)}
              <span className="block text-xs font-normal text-muted">{user.email}</span>
            </span>,
            titleCase(user.userType),
            accountProviderLabel(locale, userAccountProvider(user)),
            isUserLoginLocked(user) ? (
              <span key={`${user.id}-lock`} className="badge badge-bad">
                {t(locale, "users.loginLocked")}
              </span>
            ) : (
              t(locale, "users.loginUnlocked")
            ),
            <StatusBadge key={`${user.id}-s`} status={user.status} locale={locale} />,
          ])}
        />
      </PageListShell>
    </>
  );
}
