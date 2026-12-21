import { z } from "zod";
import { NOTIFICATION_CATEGORIES, NOTIFICATION_CHANNELS } from "@/lib/api/types";

/**
 * Sibling `egms-docs` was unavailable. Values follow
 * `lib/api/notifications.ts` (`GET /admin/notifications`,
 * `GET /admin/notifications/metrics`, `GET/PUT /users/me/notification-preferences`),
 * `lib/api/types.ts` (`Notification`, `NotificationPreference`,
 * `AdminNotificationMetrics`, `NOTIFICATION_CATEGORIES`, `NOTIFICATION_CHANNELS`),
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

export const adminNotificationSchema = z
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

export const adminNotificationMetricsSchema = z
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

export const listAdminNotificationsQuerySchema = z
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
export type AdminNotificationRecord = z.infer<typeof adminNotificationSchema>;
export type AdminNotificationMetricsRecord = z.infer<
  typeof adminNotificationMetricsSchema
>;
export type NotificationPreferenceRecord = z.infer<
  typeof notificationPreferenceSchema
>;
export type SaveNotificationPreferenceInputValue = z.infer<
  typeof saveNotificationPreferenceInputSchema
>;
export type ListAdminNotificationsQuery = z.infer<
  typeof listAdminNotificationsQuerySchema
>;

export function parseAdminNotification(input: unknown) {
  return adminNotificationSchema.parse(input);
}

export function safeParseAdminNotification(input: unknown) {
  return adminNotificationSchema.safeParse(input);
}

export function parseListAdminNotificationsQuery(input: unknown) {
  return listAdminNotificationsQuerySchema.parse(input);
}

export function safeParseListAdminNotificationsQuery(input: unknown) {
  return listAdminNotificationsQuerySchema.safeParse(input);
}

export function safeParseSaveNotificationPreferenceInput(input: unknown) {
  return saveNotificationPreferenceInputSchema.safeParse(input);
}

export function safeParseNotificationPreference(input: unknown) {
  return notificationPreferenceSchema.safeParse(input);
}

export function safeParseAdminNotificationMetrics(input: unknown) {
  return adminNotificationMetricsSchema.safeParse(input);
}
