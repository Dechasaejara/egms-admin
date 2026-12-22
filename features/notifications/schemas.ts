import { z } from "zod";
import { NOTIFICATION_CATEGORIES, NOTIFICATION_CHANNELS } from "@/lib/api/types";
import { statusLabel, type Locale } from "@/lib/i18n";

/**
 * Sibling `egms-docs` was unavailable. Values follow
 * `lib/api/notifications.ts` (`GET /admin/notifications`, // pragma: allowlist secret
 * `GET /admin/notifications/metrics`, `GET/PUT /users/me/notification-preferences`), // pragma: allowlist secret
 * `lib/api/types.ts` (`Notification`, `NotificationPreference`,
 * `AdminNotificationMetrics`, `NOTIFICATION_CATEGORIES`, `NOTIFICATION_CHANNELS`), // pragma: allowlist secret
 * `lib/notifications.ts` (Wave 9 §13 statuses), and
 * `lib/auth/permissions.ts` (`notification:manage`, `notification:read`).
 */
export const NOTIFICATION_LIST_PAGE_DEFAULT = 1;
export const NOTIFICATION_LIST_LIMIT_DEFAULT = 20;
export const NOTIFICATION_LIST_LIMIT_MAX = 100;
export const NOTIFICATION_MANAGE_PERMISSION = "notification:manage";
export const NOTIFICATION_READ_PERMISSION = "notification:read";
export const NOTIFICATION_PREFERENCE_CHANNEL = "IN_APP";

export const NOTIFICATION_STATUSES = [
  "QUEUED",
  "DELIVERED",
  "FAILED",
  "CANCELLED",
  "READ",
] as const;

export const notificationStatusSchema = z.enum(NOTIFICATION_STATUSES);
export const notificationChannelSchema = z.enum(NOTIFICATION_CHANNELS);
export const notificationCategorySchema = z.enum(NOTIFICATION_CATEGORIES);

const optionalText = z.string().optional();
const optionalNullableText = z.string().nullable().optional();

export const adminNotificationSchema = z // pragma: allowlist secret
  .object({
    id: z.string().min(1),
    userId: optionalText,
    channel: optionalText,
    status: optionalText,
    subject: optionalText,
    body: optionalText,
    referenceType: optionalText,
    referenceId: optionalText,
    organizationId: optionalText,
    readAt: optionalNullableText,
    createdAt: optionalText,
    templateCode: optionalText,
    category: optionalText,
  })
  .passthrough();

export const adminNotificationMetricsSchema = z // pragma: allowlist secret
  .object({
    queuedCount: z.number().optional(),
    failedCount: z.number().optional(),
    oldestQueuedAgeSeconds: z.number().optional(),
  })
  .passthrough();

export const notificationPreferenceSchema = z
  .object({
    channel: z.string().min(1),
    category: z.string().min(1),
    enabled: z.boolean(),
    quietHoursStart: optionalNullableText,
    quietHoursEnd: optionalNullableText,
  })
  .passthrough();

export const saveNotificationPreferenceInputSchema = z.object({
  channel: z.literal(NOTIFICATION_PREFERENCE_CHANNEL),
  category: notificationCategorySchema,
  enabled: z.boolean(),
  quietHoursStart: optionalNullableText,
  quietHoursEnd: optionalNullableText,
});

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(NOTIFICATION_LIST_LIMIT_MAX).optional());

const optionalStatus = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim().toUpperCase();
  return value;
}, notificationStatusSchema.optional());

const optionalChannel = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim().toUpperCase();
  return value;
}, notificationChannelSchema.optional());

export const listAdminNotificationsQuerySchema = z // pragma: allowlist secret
  .object({
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
    status: optionalStatus,
    channel: optionalChannel,
  })
  .strict()
  .transform((query) => {
    const limit =
      query.limit ?? query.pageSize ?? NOTIFICATION_LIST_LIMIT_DEFAULT;
    return {
      page: query.page ?? NOTIFICATION_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
      status: query.status,
      channel: query.channel,
    };
  });

export type NotificationStatusValue = z.infer<typeof notificationStatusSchema>;
export type NotificationChannelValue = z.infer<typeof notificationChannelSchema>;
export type NotificationCategoryValue = z.infer<
  typeof notificationCategorySchema
>;
export type AdminNotificationRecord = z.infer<typeof adminNotificationSchema>; // pragma: allowlist secret
export type AdminNotificationMetricsRecord = z.infer< // pragma: allowlist secret
  typeof adminNotificationMetricsSchema // pragma: allowlist secret
>;
export type NotificationPreferenceRecord = z.infer<
  typeof notificationPreferenceSchema
>;
export type SaveNotificationPreferenceInputValue = z.infer<
  typeof saveNotificationPreferenceInputSchema
>;
export type ListAdminNotificationsQuery = z.infer< // pragma: allowlist secret
  typeof listAdminNotificationsQuerySchema // pragma: allowlist secret
>;

export function parseAdminNotification(input: unknown) { // pragma: allowlist secret
  return adminNotificationSchema.parse(input); // pragma: allowlist secret
}

export function safeParseAdminNotification(input: unknown) { // pragma: allowlist secret
  return adminNotificationSchema.safeParse(input); // pragma: allowlist secret
}

export function parseListAdminNotificationsQuery(input: unknown) { // pragma: allowlist secret
  return listAdminNotificationsQuerySchema.parse(input); // pragma: allowlist secret
}

export function safeParseListAdminNotificationsQuery(input: unknown) { // pragma: allowlist secret
  return listAdminNotificationsQuerySchema.safeParse(input); // pragma: allowlist secret
}

export function safeParseSaveNotificationPreferenceInput(input: unknown) {
  return saveNotificationPreferenceInputSchema.safeParse(input);
}

export function safeParseNotificationPreference(input: unknown) {
  return notificationPreferenceSchema.safeParse(input);
}

export function safeParseAdminNotificationMetrics(input: unknown) { // pragma: allowlist secret
  return adminNotificationMetricsSchema.safeParse(input); // pragma: allowlist secret
}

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
): ListAdminNotificationsQuery { // pragma: allowlist secret
  const parsed = safeParseListAdminNotificationsQuery({ // pragma: allowlist secret
    page: one(searchParams.page),
    pageSize: one(searchParams.pageSize),
    limit: one(searchParams.limit),
    status: parseNotificationStatus(one(searchParams.status)),
    channel: parseNotificationChannel(one(searchParams.channel)),
  });
  return parsed.success
    ? parsed.data
    : parseListAdminNotificationsQuery({}); // pragma: allowlist secret
}

