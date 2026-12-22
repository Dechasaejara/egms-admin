import "server-only";

import { Suspense } from "react";
import type { AuthUser } from "@/lib/api/types";
import { canManageNotifications } from "@/lib/auth/permissions";
import {
  getAdminNotificationMetricsForFeature, // pragma: allowlist secret
  listAdminNotificationsForFeature, // pragma: allowlist secret
} from "@/features/notifications/api";
import {
  NotificationOpsGrid,
  type NotificationOpsGridModel,
} from "@/features/notifications/NotificationOpsGrid";
import { parseNotificationOpsListUrlQuery } from "@/features/notifications/schemas";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import { query, type FeatureResult } from "@/lib/query";

type NotificationOpsModel = NotificationOpsGridModel & {
  queuedCount?: number;
  failedCount?: number;
};

async function loadNotificationOpsModel(
  actor: AuthUser,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<NotificationOpsModel>> {
  if (!canManageNotifications(actor)) return { kind: "forbidden" };

  const urlQuery = parseNotificationOpsListUrlQuery(params);
  const [metrics, rows] = await Promise.all([
    query((token) => getAdminNotificationMetricsForFeature(token)), // pragma: allowlist secret
    query((token) => listAdminNotificationsForFeature(token, urlQuery)), // pragma: allowlist secret
  ]);
  if (!rows.ok) return { kind: "error", error: rows.error };

  const serverPagination = toServerPagination(
    rows.data.pageInfo,
    urlQuery.pageSize,
    urlQuery.page,
  );

  return {
    kind: "ok",
    data: {
      rows: rows.data.data,
      totalItems: serverPagination.totalItems,
      listQuery: {
        page: serverPagination.page,
        pageSize: serverPagination.pageSize,
        limit: serverPagination.pageSize,
        status: urlQuery.status,
        channel: urlQuery.channel,
      },
      queuedCount:
        metrics.ok && typeof metrics.data.queuedCount === "number"
          ? metrics.data.queuedCount
          : undefined,
      failedCount:
        metrics.ok && typeof metrics.data.failedCount === "number"
          ? metrics.data.failedCount
          : undefined,
    },
  };
}

export async function NotificationOpsPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadNotificationOpsModel(actor, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { queuedCount, failedCount, ...gridModel } = model.data;
  const showQueued = queuedCount != null;
  const showFailed = failedCount != null;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "platform.notificationOpsTitle")}
        description={t(locale, "platform.notificationOpsBody")}
        meta={
          showQueued || showFailed ? (
            <>
              {showQueued ? (
                <span>
                  {t(locale, "platform.queued")}: {queuedCount}
                </span>
              ) : null}
              {showFailed ? (
                <span>
                  {t(locale, "platform.failed")}: {failedCount}
                </span>
              ) : null}
            </>
          ) : (
            <span>
              {t(locale, "grid.recordCount", { count: gridModel.totalItems })}
            </span>
          )
        }
      />
      <PageListShell>
        <Suspense fallback={<RouteSkeleton />}>
          <NotificationOpsGrid locale={locale} model={gridModel} />
        </Suspense>
      </PageListShell>
    </>
  );
}
