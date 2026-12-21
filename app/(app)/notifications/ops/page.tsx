import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { listAdminNotificationsPage, getAdminNotificationMetrics } from "@/lib/api/notifications";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canManageNotifications } from "@/lib/auth/permissions";
import { formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function NotificationOpsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; channel?: string }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!canManageNotifications(user)) return <ForbiddenState locale={locale} />;

  const { status, channel } = params;
  const [metrics, rows] = await Promise.all([
    query((token) => getAdminNotificationMetrics(token)),
    query((token) => listAdminNotificationsPage(token, { status, channel, limit: 50 })),
  ]);
  if (!rows.ok) return <PageFailure locale={locale} error={rows.error} />;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "platform.notificationOpsTitle")}
        description={t(locale, "platform.notificationOpsBody")}
        meta={
          metrics.ok ? (
            <>
              <span>
                {t(locale, "platform.queued")}: {metrics.data.queuedCount ?? 0}
              </span>
              <span>
                {t(locale, "platform.failed")}: {metrics.data.failedCount ?? 0}
              </span>
            </>
          ) : null
        }
      />
      <PageListShell>
        <DataGrid
          locale={locale}
          features={{ ...LIST_GRID_FEATURES, edit: false }}
          rowIds={rows.data.data.map((row) => row.id)}
          columns={[
            t(locale, "common.name"),
            t(locale, "platform.channel"),
            t(locale, "common.status"),
            t(locale, "platform.template"),
            t(locale, "common.created"),
          ]}
          empty={t(locale, "notifications.empty")}
          rows={rows.data.data.map((row) => [
            row.subject || row.body || row.id.slice(0, 8),
            row.channel ?? "—",
            <StatusBadge key={`${row.id}-s`} status={row.status} locale={locale} />,
            row.templateCode ?? row.category ?? "—",
            formatDateTime(row.createdAt, locale),
          ])}
        />
      </PageListShell>
    </>
  );
}
