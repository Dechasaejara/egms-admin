"use server";

import { canAccessAdminPortal } from "@/lib/auth/permissions";
import {
  createNotificationStreamTicket,
  listNotificationPreferences,
  listNotificationsPage,
  markNotificationRead,
  upsertNotificationPreference,
} from "@/features/notifications/api";
import type {
  Notification,
  NotificationPreference,
  NotificationStreamTicket,
} from "@/lib/api/types";
import { runMutation, type ActionState } from "@/lib/actions/state";
import { query, type QueryResult } from "@/lib/query";

export async function listNotificationsAction(
  options: { page?: number; limit?: number; unreadOnly?: boolean } = {},
): Promise<
  QueryResult<{
    items: Notification[];
    totalItems: number;
    totalPages: number;
    currentPage: number;
    unreadTotal: number;
  }>
> {
  const page = options.page ?? 1;
  const limit = options.limit ?? 20;
  const unreadOnly = options.unreadOnly;

  const result = await query(async (token) => {
    const listPromise = listNotificationsPage(token, { page, limit, unreadOnly });
    const unreadPromise = unreadOnly
      ? listPromise
      : listNotificationsPage(token, { page: 1, limit: 1, unreadOnly: true });
    const [list, unread] = await Promise.all([listPromise, unreadPromise]);
    return { list, unreadTotal: unread.pageInfo.totalItems };
  });

  if (!result.ok) return result;
  const { list, unreadTotal } = result.data;
  return {
    ok: true,
    data: {
      items: list.data,
      totalItems: list.pageInfo.totalItems,
      totalPages: list.pageInfo.totalPages,
      currentPage: list.pageInfo.currentPage,
      unreadTotal,
    },
  };
}

export async function getUnreadNotificationCountAction(): Promise<QueryResult<number>> {
  const filtered = await query((token) =>
    listNotificationsPage(token, { page: 1, limit: 1, unreadOnly: true }),
  );
  if (filtered.ok) {
    return { ok: true, data: filtered.data.pageInfo.totalItems };
  }
  return filtered;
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
  { authorize: canAccessAdminPortal });
}
