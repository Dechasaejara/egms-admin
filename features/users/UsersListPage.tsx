import "server-only";

import { Suspense } from "react";
import type { AuthUser } from "@/lib/api/types";
import { listUsersPage } from "@/features/users/api";
import {
  canCreateUsers,
  canManageUsers,
  canReadUsers,
} from "@/lib/auth/permissions";
import {
  UsersListGrid,
  type UsersListGridModel,
} from "@/features/users/UsersListGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import { query, type FeatureResult } from "@/lib/query";
import {
  parseUsersListUrlQuery,
  type UsersListUrlQuery,
} from "@/features/users/users-list-query";

async function loadUsersListModel(
  actor: AuthUser,
  urlQuery: UsersListUrlQuery,
): Promise<FeatureResult<UsersListGridModel>> {
  if (!canReadUsers(actor)) return { kind: "forbidden" };

  const users = await query((token) =>
    listUsersPage(token, {
      page: urlQuery.page,
      pageSize: urlQuery.pageSize,
      sortBy: urlQuery.sortBy,
      sortOrder: urlQuery.sortOrder,
    }),
  );
  if (!users.ok) return { kind: "error", error: users.error };

  const serverPagination = toServerPagination(
    users.data.pageInfo,
    urlQuery.pageSize,
    urlQuery.page,
  );

  return {
    kind: "ok",
    data: {
      rows: users.data.data,
      totalItems: serverPagination.totalItems,
      allowCreate: canCreateUsers(actor),
      allowManage: canManageUsers(actor),
      listQuery: {
        ...urlQuery,
        page: serverPagination.page,
        pageSize: serverPagination.pageSize,
      },
    },
  };
}

export async function UsersListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const urlQuery = parseUsersListUrlQuery(params);
  const model = await loadUsersListModel(actor, urlQuery);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  return (
    <>
      <PageHeader
        title={t(locale, "users.title")}
        description={t(locale, "users.description")}
        locale={locale}
        meta={
          <span>
            {t(locale, "grid.recordCount", {
              count: model.data.totalItems,
            })}
          </span>
        }
      />
      <PageListShell>
        <Suspense fallback={<RouteSkeleton />}>
          <UsersListGrid locale={locale} model={model.data} />
        </Suspense>
      </PageListShell>
    </>
  );
}
