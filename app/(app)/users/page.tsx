import { listOrganizations } from "@/lib/api/organizations";
import { listUsers } from "@/lib/api/users";
import { displayName } from "@/lib/auth/permissions";
import { CreateUserForm } from "@/components/forms/CreateUserForm";
import { EditUserForm } from "@/components/forms/EditUserForm";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { titleCase } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function UsersPage() {
  const locale = await getLocale();
  const [users, organizations] = await Promise.all([
    query((token) => listUsers(token)),
    query((token) => listOrganizations(token)),
  ]);
  if (!users.ok) {
    return <PageFailure locale={locale} error={users.error} />;
  }

  return (
    <>
      <PageHeader
        title={t(locale, "users.title")}
        description={t(locale, "users.description")}
        locale={locale}
      />
      <div className="detail-list-shell">
        <DataGrid
          locale={locale}
          features={{ filters: true, selection: true }}
          create={{
            label: t(locale, "users.create"),
            title: t(locale, "users.create"),
            description: t(locale, "users.description"),
            form: <CreateUserForm locale={locale} organizations={organizations} modal />,
          }}
          edit={{
            title: t(locale, "users.editTitle"),
            description: t(locale, "users.editBody"),
            forms: Object.fromEntries(
              users.data.map((user) => [
                user.id,
                <EditUserForm key={user.id} locale={locale} user={user} modal />,
              ]),
            ),
          }}
          rowIds={users.data.map((user) => user.id)}
          viewHref="/users/{id}"
          searchValues={users.data.map((user) =>
            [user.email, user.firstName, user.lastName, user.userType, user.status]
              .filter(Boolean)
              .join(" "),
          )}
          columns={[t(locale, "common.user"), t(locale, "common.type"), t(locale, "common.status")]}
          empty={t(locale, "users.empty")}
          rows={users.data.map((user) => [
            <span key={user.id} className="font-medium">
              {displayName(user)}
              <span className="block text-xs font-normal text-muted">{user.email}</span>
            </span>,
            titleCase(user.userType),
            <StatusBadge key={`${user.id}-s`} status={user.status} locale={locale} />,
          ])}
        />
      </div>
    </>
  );
}
