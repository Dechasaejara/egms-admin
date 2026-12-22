import "server-only";
import { apiPage, apiRequest } from "@/lib/api/client";
import {
  adminNotificationMetricsSchema,
  adminNotificationSchema,
  listAdminNotificationsQuerySchema,
  notificationPreferenceSchema,
  type ListAdminNotificationsQuery,
} from "@/features/notifications/schemas";
import type {
  AdminNotificationMetrics,
  Notification,
  NotificationPreference,
  NotificationStreamTicket,
  Paginated,
} from "@/lib/api/types";

export type NotificationListFilters = {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
};

export function listNotificationsPage(
  token: string,
  filters: NotificationListFilters = {},
) {
  const { page, limit, unreadOnly } = filters;
  // Wave 9 §13: page + limit + optional unreadOnly — not pageSize / isRead.
  return apiPage<Notification>("/notifications", {
    token,
    query: {
      page,
      limit,
      unreadOnly: unreadOnly ? "true" : undefined,
    },
  });
}

export function markNotificationRead(token: string, id: string) {
  return apiRequest<Notification>(`/notifications/${id}/read`, {
    method: "PATCH",
    token,
  });
}

export function createNotificationStreamTicket(token: string) {
  return apiRequest<NotificationStreamTicket>("/notifications/stream-ticket", {
    method: "POST",
    token,
  });
}

export function listNotificationPreferences(token: string) {
  return apiRequest<NotificationPreference[]>("/users/me/notification-preferences", {
    token,
  });
}

export function upsertNotificationPreference(
  token: string,
  input: NotificationPreference,
) {
  return apiRequest<NotificationPreference>("/users/me/notification-preferences", {
    method: "PUT",
    token,
    body: input,
  });
}

export function listAdminNotificationsPage(
  token: string,
  filters: {
    page?: number;
    limit?: number;
    status?: string;
    channel?: string;
    from?: string;
    to?: string;
  } = {},
) {
  const { page, limit, ...rest } = filters;
  return apiPage<Notification>("/admin/notifications", {
    token,
    query: {
      page,
      limit,
      ...rest,
    },
  });
}

export function getAdminNotificationMetrics(token: string) {
  return apiRequest<AdminNotificationMetrics>("/admin/notifications/metrics", {
    token,
  });
}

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
