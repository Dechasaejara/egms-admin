"use server";

import {
  createNotificationStreamTicket,
  listNotificationPreferences,
  listNotificationsPage,
  markNotificationRead,
  upsertNotificationPreference,
} from "@/lib/api/notifications";
import { apiListAll } from "@/lib/api/client";
import type {
  Notification,
  NotificationPreference,
  NotificationStreamTicket,
} from "@/lib/api/types";
import { runMutation, type ActionState } from "@/lib/actions/state";
import { countUnreadNotifications } from "@/lib/notifications";
import { query, type QueryResult } from "@/lib/query";

export async function listNotificationsAction(
  options: { page?: number; limit?: number; unreadOnly?: boolean } = {},
): Promise<
  QueryResult<{
    items: Notification[];
    totalItems: number;
    totalPages: number;
    currentPage: number;
  }>
> {
  const result = await query((token) =>
    listNotificationsPage(token, {
      page: options.page ?? 1,
      limit: options.limit ?? 20,
      unreadOnly: options.unreadOnly,
    }),
  );
  if (!result.ok) return result;
  return {
    ok: true,
    data: {
      items: result.data.data,
      totalItems: result.data.pageInfo.totalItems,
      totalPages: result.data.pageInfo.totalPages,
      currentPage: result.data.pageInfo.currentPage,
    },
  };
}

export async function getUnreadNotificationCountAction(): Promise<QueryResult<number>> {
  const filtered = await query((token) =>
    listNotificationsPage(token, { page: 1, limit: 1, unreadOnly: true }),
  );
  if (filtered.ok && filtered.data.pageInfo.totalItems > 0) {
    return { ok: true, data: filtered.data.pageInfo.totalItems };
  }

  const listed = await query((token) =>
    apiListAll<Notification>("/notifications", { token }, { pageSize: 100, maxPages: 10 }),
  );
  if (!listed.ok) {
    return filtered.ok ? { ok: true, data: 0 } : listed;
  }

  return { ok: true, data: countUnreadNotifications(listed.data) };
}

export async function markNotificationReadAction(
  id: string,
): Promise<QueryResult<Notification>> {
  return query((token) => markNotificationRead(token, id));
}

export async function getNotificationStreamTicketAction(): Promise<
  QueryResult<NotificationStreamTicket>
> {
  return query((token) => createNotificationStreamTicket(token));
}

export async function listNotificationPreferencesAction(): Promise<
  QueryResult<NotificationPreference[]>
> {
  return query((token) => listNotificationPreferences(token));
}

export async function upsertNotificationPreferenceAction(
  input: NotificationPreference,
): Promise<QueryResult<NotificationPreference>> {
  return query((token) => upsertNotificationPreference(token, input));
}

export async function saveNotificationPreferenceAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const start = String(formData.get("quietHoursStart") ?? "").trim();
  const end = String(formData.get("quietHoursEnd") ?? "").trim();
  return runMutation("/notifications/preferences", (token) =>
    upsertNotificationPreference(token, {
      channel: "IN_APP",
      category: String(formData.get("category") ?? ""),
      enabled: formData.getAll("enabled").includes("true"),
      quietHoursStart: start || null,
      quietHoursEnd: end || null,
    }),
  );
}
