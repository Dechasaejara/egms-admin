import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { listAdminNotificationsPage, getAdminNotificationMetrics } from "@/lib/api/notifications";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canManageNotifications } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function NotificationOpsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; channel?: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canManageNotifications(user)) return <ForbiddenState locale={locale} />;

  const { status, channel } = await searchParams;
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
