import "server-only";

import {
  getAdminNotificationMetrics,
  listAdminNotificationsPage,
  listNotificationPreferences,
} from "@/lib/api/notifications";
import type {
  AdminNotificationMetrics,
  Notification,
  NotificationPreference,
  Paginated,
} from "@/lib/api/types";
import {
  adminNotificationMetricsSchema,
  adminNotificationSchema,
  listAdminNotificationsQuerySchema,
  notificationPreferenceSchema,
  type ListAdminNotificationsQuery,
} from "@/features/notifications/schemas";

function logNotificationParseFailure(scope: string, error: unknown) {
  console.error(`Notification ${scope} failed schema parse`, error);
}

function keepNotification(scope: string, row: Notification): Notification {
  const parsed = adminNotificationSchema.safeParse(row);
  if (!parsed.success) {
    logNotificationParseFailure(scope, parsed.error.flatten());
  }
  return row;
}

function keepPreference(
  scope: string,
  row: NotificationPreference,
): NotificationPreference {
  const parsed = notificationPreferenceSchema.safeParse(row);
  if (!parsed.success) {
    logNotificationParseFailure(scope, parsed.error.flatten());
  }
  return row;
}

/**
 * Gateway list: GET `/admin/notifications` with `page` + `limit`
 * and optional `status` / `channel`.
 */
export async function listAdminNotificationsForFeature(
  token: string,
  filters: ListAdminNotificationsQuery | Record<string, unknown> = {},
): Promise<Paginated<Notification>> {
  const query = listAdminNotificationsQuerySchema.parse(filters);
  const page = await listAdminNotificationsPage(token, {
    page: query.page,
    limit: query.limit,
    status: query.status,
    channel: query.channel,
  });
  return {
    ...page,
    data: page.data.map((row) => keepNotification("ops list row", row)),
  };
}

export async function getAdminNotificationMetricsForFeature(
  token: string,
): Promise<AdminNotificationMetrics> {
  const metrics = await getAdminNotificationMetrics(token);
  const parsed = adminNotificationMetricsSchema.safeParse(metrics);
  if (!parsed.success) {
    logNotificationParseFailure("metrics", parsed.error.flatten());
  }
  return metrics;
}

export async function listNotificationPreferencesForFeature(
  token: string,
): Promise<NotificationPreference[]> {
  const rows = await listNotificationPreferences(token);
  const list = Array.isArray(rows) ? rows : [];
  return list.map((row) => keepPreference("preference row", row));
}

export {
  getAdminNotificationMetrics,
  listAdminNotificationsPage,
  listNotificationPreferences,
};
