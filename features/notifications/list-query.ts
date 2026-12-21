import {
  NOTIFICATION_CHANNELS,
} from "@/lib/api/types";
import { statusLabel, type Locale } from "@/lib/i18n";
import {
  NOTIFICATION_STATUSES,
  parseListAdminNotificationsQuery,
  safeParseListAdminNotificationsQuery,
  type ListAdminNotificationsQuery,
  type NotificationChannelValue,
  type NotificationStatusValue,
} from "@/features/notifications/schemas";

const STATUS_SET = new Set<string>(NOTIFICATION_STATUSES);
const CHANNEL_SET = new Set<string>(NOTIFICATION_CHANNELS);

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export function parseNotificationStatus(
  value?: string | null,
): NotificationStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return STATUS_SET.has(status)
    ? (status as NotificationStatusValue)
    : undefined;
}

export function parseNotificationChannel(
  value?: string | null,
): NotificationChannelValue | undefined {
  const channel = value?.trim().toUpperCase();
  if (!channel) return undefined;
  return CHANNEL_SET.has(channel)
    ? (channel as NotificationChannelValue)
    : undefined;
}

export function notificationStatusFacetOptions(locale: Locale) {
  return NOTIFICATION_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
  }));
}

export function notificationChannelFacetOptions() {
  return NOTIFICATION_CHANNELS.map((channel) => ({
    value: channel,
    label: channel,
    searchText: channel,
  }));
}

export function parseNotificationOpsListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): ListAdminNotificationsQuery {
  const parsed = safeParseListAdminNotificationsQuery({
    page: one(searchParams.page),
    pageSize: one(searchParams.pageSize),
    limit: one(searchParams.limit),
    status: parseNotificationStatus(one(searchParams.status)),
    channel: parseNotificationChannel(one(searchParams.channel)),
  });
  return parsed.success
    ? parsed.data
    : parseListAdminNotificationsQuery({});
}
