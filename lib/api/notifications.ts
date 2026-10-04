import "server-only";
import { apiPage, apiRequest } from "@/lib/api/client";
import type {
  AdminNotificationMetrics,
  Notification,
  NotificationPreference,
  NotificationStreamTicket,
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
  return apiPage<Notification>("/notifications", {
    token,
    query: {
      page,
      limit,
      pageSize: limit,
      unreadOnly: unreadOnly ? "true" : undefined,
      isRead: unreadOnly ? "false" : undefined,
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
      pageSize: limit,
      ...rest,
    },
  });
}

export function getAdminNotificationMetrics(token: string) {
  return apiRequest<AdminNotificationMetrics>("/admin/notifications/metrics", {
    token,
  });
}
