import { listUsers } from "@/lib/api/users";
import { displayName } from "@/lib/auth/permissions";
import { DataGrid } from "@/components/ui/DataGrid";
import { FilterForm } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { titleCase } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const locale = await getLocale();
  const { q } = await searchParams;
  const users = await query((token) => listUsers(token, { search: q }));
  if (!users.ok) {
    return <PageFailure locale={locale} error={users.error} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(locale, "users.title")}
        description={t(locale, "users.description")}
        newButton={{ href: "/users/new", label: t(locale, "users.create") }}
      />
    
      <DataGrid
        locale={locale}
        features={{ filters: true, selection: true }}
        rowIds={users.data.map((user) => user.id)}
        viewHref="/users/{id}"
        editHref="/users/{id}"
        columns={[t(locale, "common.user"), t(locale, "common.type"), t(locale, "common.status")]}
        empty={t(locale, "users.empty")}
        rows={users.data.map((user) => [
          <span key={user.id} className="font-medium">
            {displayName(user)}
            <span className="block text-xs font-normal text-muted">{user.email}</span>
          </span>,
          titleCase(user.userType),
          <StatusBadge key={`${user.id}-s`} status={user.status} />,
        ])}
      />
    </div>
  );
}
