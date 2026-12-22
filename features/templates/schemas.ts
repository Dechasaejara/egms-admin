import { z } from "zod";
import { NOTIFICATION_CHANNELS, RECORD_STATUSES } from "@/lib/api/types";

/**
 * Sibling `egms-docs` was unavailable. Values follow
 * `lib/api/admin.ts` (`listNotificationTemplates`, `upsertNotificationTemplate`), // pragma: allowlist secret
 * `lib/api/types.ts` (`NotificationTemplate`, `NOTIFICATION_CHANNELS`),
 * the `/templates` console (`ACTIVE` / `INACTIVE`), and
 * `lib/auth/permissions.ts` (`admin:system`). // pragma: allowlist secret
 */
export const TEMPLATE_LIST_PAGE_DEFAULT = 1;
export const TEMPLATE_LIST_LIMIT_DEFAULT = 20;
export const TEMPLATE_LIST_LIMIT_MAX = 100;
export const TEMPLATE_PERMISSION = "admin:system"; // pragma: allowlist secret

export const NOTIFICATION_TEMPLATE_STATUSES = RECORD_STATUSES;

export const notificationChannelSchema = z.enum(NOTIFICATION_CHANNELS);
export const notificationTemplateStatusSchema = z.enum(
  NOTIFICATION_TEMPLATE_STATUSES,
);

const optionalText = z.string().optional();

export const notificationTemplateSchema = z
  .object({
    id: optionalText,
    code: z.string().min(1),
    name: z.string().min(1),
    channel: z.string().min(1),
    languageId: z.string().min(1),
    subject: optionalText,
    body: z.string().min(1),
    status: optionalText,
  })
  .passthrough();

export const upsertNotificationTemplateInputSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  channel: notificationChannelSchema,
  languageId: z.string().min(1),
  subject: optionalText,
  body: z.string().min(1),
  status: notificationTemplateStatusSchema.optional(),
});

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(TEMPLATE_LIST_LIMIT_MAX).optional());

export const listTemplatesQuerySchema = z
  .object({
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .strict()
  .transform((query) => {
    const limit = query.limit ?? query.pageSize ?? TEMPLATE_LIST_LIMIT_DEFAULT;
    return {
      page: query.page ?? TEMPLATE_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type NotificationChannelValue = z.infer<typeof notificationChannelSchema>;
export type NotificationTemplateStatusValue = z.infer<
  typeof notificationTemplateStatusSchema
>;
export type NotificationTemplateRecord = z.infer<
  typeof notificationTemplateSchema
>;
export type UpsertNotificationTemplateInputValue = z.infer<
  typeof upsertNotificationTemplateInputSchema
>;
export type ListTemplatesQuery = z.infer<typeof listTemplatesQuerySchema>;

export function parseNotificationTemplate(input: unknown) {
  return notificationTemplateSchema.parse(input);
}

export function safeParseNotificationTemplate(input: unknown) {
  return notificationTemplateSchema.safeParse(input);
}

export function parseListTemplatesQuery(input: unknown) {
  return listTemplatesQuerySchema.parse(input);
}

export function safeParseListTemplatesQuery(input: unknown) {
  return listTemplatesQuerySchema.safeParse(input);
}

export function safeParseUpsertNotificationTemplateInput(input: unknown) {
  return upsertNotificationTemplateInputSchema.safeParse(input);
}

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export function parseTemplatesListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): ListTemplatesQuery {
  const parsed = safeParseListTemplatesQuery({
    page: one(searchParams.page),
    pageSize: one(searchParams.pageSize),
    limit: one(searchParams.limit),
  });
  return parsed.success ? parsed.data : parseListTemplatesQuery({});
}

