"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { AuthUser, Organization } from "@/lib/api/types";
import { displayName } from "@/lib/auth/permissions";
import { EditUserForm } from "@/features/users/forms/EditUserForm";
import { accountProviderLabel } from "@/features/users/schemas";
import {
  DataGrid,
  type DataGridQuery,
} from "@/components/ui/DataGrid";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate, titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import {
  usersListSortToApi,
  type UsersListUrlQuery,
} from "@/features/users/schemas";
import { isUserLoginLocked, userAccountProvider } from "@/features/account/user-account";

import { useEffect, useState } from "react";
import { CreateUserForm } from "@/features/users/forms/CreateUserForm";
import { SectionFailure } from "@/components/ui/QueryState";
import type { QueryResult } from "@/lib/query";
import { loadCreateUserOrganizations } from "@/features/users/actions";

export type UsersListGridModel = {
  rows: AuthUser[];
  totalItems: number;
  allowCreate: boolean;
  allowManage: boolean;
  listQuery: UsersListUrlQuery;
};

function LoginLockCell({ locale, user }: { locale: Locale; user: AuthUser }) {
  if (!isUserLoginLocked(user)) {
    return (
      <span className="access-lock-chip is-clear">
        {t(locale, "users.loginUnlocked")}
      </span>
    );
  }
  return (
    <span className="access-lock-chip">
      <span className="badge badge-bad">{t(locale, "users.loginLocked")}</span>
      {(user.failedLoginCount ?? 0) > 0 ? (
        <span className="access-lock-meta">
          {t(locale, "users.failedLoginCount")}: {user.failedLoginCount}
        </span>
      ) : null}
      {user.lockedUntil ? (
        <span className="access-lock-meta">
          {t(locale, "users.lockedUntil")}: {formatDate(user.lockedUntil, locale)}
        </span>
      ) : null}
    </span>
  );
}

function writeUsersListUrl(
  pathname: string,
  current: URLSearchParams,
  next: DataGridQuery,
) {
  const params = new URLSearchParams(current.toString());
  const { sortBy, sortOrder } = usersListSortToApi(next.sort);

  if (next.page > 1) params.set("page", String(next.page));
  else params.delete("page");

  params.set("pageSize", String(next.pageSize));

  params.delete("q");
  params.delete("status");
  params.delete("userType");

  if (next.sort) {
    params.set("sortBy", sortBy);
    params.set("sortOrder", sortOrder);
  } else {
    params.delete("sortBy");
    params.delete("sortOrder");
  }

  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function UsersListGrid({
  locale,
  model,
}: {
  locale: Locale;
  model: UsersListGridModel;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { rows, totalItems, allowCreate, allowManage, listQuery } = model;
  const byId = useMemo(() => new Map(rows.map((user) => [user.id, user])), [rows]);

  const query: DataGridQuery = {
    search: "",
    sort: listQuery.sort,
    filters: {},
    page: listQuery.page,
    pageSize: listQuery.pageSize,
  };

  const onQueryChange = useCallback(
    (next: DataGridQuery) => {
      router.replace(writeUsersListUrl(pathname, searchParams, next));
    },
    [pathname, router, searchParams],
  );

  return (
    <DataGrid
      locale={locale}
      features={{ ...SERVER_LIST_GRID_FEATURES, sorting: true }}
      query={query}
      onQueryChange={onQueryChange}
      totalItems={totalItems}
      exportFilename="egms-users"
      create={
        allowCreate
          ? {
              label: t(locale, "users.create"),
              title: t(locale, "users.create"),
              description: t(locale, "users.createHint"),
              form: <CreateUserFormModal locale={locale} />,
            }
          : undefined
      }
      edit={
        allowManage
          ? {
              title: t(locale, "users.editTitle"),
              description: t(locale, "users.editBody"),
              renderForm: (id) => {
                const user = byId.get(id);
                return user ? (
                  <EditUserForm locale={locale} user={user} modal />
                ) : null;
              },
            }
          : undefined
      }
      rowIds={rows.map((user) => user.id)}
      viewHref="/users/{id}"
      columns={[
        { id: "user", label: t(locale, "common.user"), sortable: true },
        { id: "type", label: t(locale, "common.type"), sortable: true },
        {
          id: "provider",
          label: t(locale, "users.accountProvider"),
          sortable: true,
        },
        {
          id: "loginLock",
          label: t(locale, "users.loginLock"),
          sortable: true,
        },
        { id: "status", label: t(locale, "common.status"), sortable: true },
      ]}
      empty={t(locale, "users.empty")}
      rows={rows.map((user) => [
        <span key={user.id} className="font-medium">
          {displayName(user)}
          <span className="block text-xs font-normal text-muted">
            {user.email}
          </span>
        </span>,
        titleCase(user.userType),
        accountProviderLabel(locale, userAccountProvider(user)),
        <LoginLockCell key={`${user.id}-lock`} locale={locale} user={user} />,
        <StatusBadge key={`${user.id}-s`} status={user.status} locale={locale} />,
      ])}
    />
  );
}

export function CreateUserFormModal({ locale }: { locale: Locale }) {
  const [organizations, setOrganizations] = useState<QueryResult<
    Organization[]
  > | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadCreateUserOrganizations().then((result) => {
      if (!cancelled) setOrganizations(result);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!organizations) {
    return (
      <p className="text-sm text-muted" role="status">
        {t(locale, "common.loading")}
      </p>
    );
  }

  if (!organizations.ok) {
    return <SectionFailure locale={locale} error={organizations.error} />;
  }

  return (
    <CreateUserForm locale={locale} organizations={organizations} modal />
  );
}
