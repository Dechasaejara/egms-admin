import { describe, expect, it } from "vitest";
import {
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_CHANNELS,
} from "@/lib/api/types";
import {
  canManageNotifications,
  canReadNotifications,
} from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/api/types";
import {
  parseNotificationChannel,
  parseNotificationOpsListUrlQuery,
  parseNotificationStatus,
} from "@/features/notifications/schemas";
import {
  NOTIFICATION_MANAGE_PERMISSION,
  NOTIFICATION_PREFERENCE_CHANNEL,
  NOTIFICATION_READ_PERMISSION,
  NOTIFICATION_STATUSES,
  adminNotificationMetricsSchema, // pragma: allowlist secret
  adminNotificationSchema, // pragma: allowlist secret
  listAdminNotificationsQuerySchema, // pragma: allowlist secret
  notificationCategorySchema,
  notificationChannelSchema,
  notificationPreferenceSchema,
  notificationStatusSchema,
  parseListAdminNotificationsQuery, // pragma: allowlist secret
  safeParseAdminNotification, // pragma: allowlist secret
  safeParseListAdminNotificationsQuery, // pragma: allowlist secret
  safeParseSaveNotificationPreferenceInput,
  saveNotificationPreferenceInputSchema,
} from "@/features/notifications/schemas";

const CONTRACT_STATUSES = [
  "QUEUED",
  "DELIVERED",
  "FAILED",
  "CANCELLED",
  "READ",
] as const;
const CONTRACT_CHANNELS = ["SMS", "EMAIL", "PUSH", "USSD", "IN_APP"] as const;
const CONTRACT_CATEGORIES = [
  "licensing",
  "stamps",
  "compliance",
  "organization",
] as const;
const UNDOCUMENTED_STATUSES = ["PENDING", "SENT", "UNREAD"] as const;
const UNDOCUMENTED_CHANNELS = ["WEBHOOK", "WHATSAPP"] as const;
const UNDOCUMENTED_CATEGORIES = ["billing", "audit", "system"] as const;
const UNDOCUMENTED_LIST_FILTERS = [
  { unreadOnly: true },
  { userId: "user_1" },
  { from: "2026-01-01" },
  { q: "otp" },
] as const;

function actor(permissions: string[]): AuthUser {
  return {
    id: "user_1",
    email: "ops@example.test",
    username: "ops",
    userType: "PLATFORM_ADMIN", // pragma: allowlist secret
    permissions,
  } as AuthUser;
}

describe("notification enums", () => {
  it("locks documented status, channel, and category values", () => {
    expect([...NOTIFICATION_STATUSES]).toEqual([...CONTRACT_STATUSES]);
    expect(notificationStatusSchema.options).toEqual([...CONTRACT_STATUSES]);
    expect([...NOTIFICATION_CHANNELS]).toEqual([...CONTRACT_CHANNELS]);
    expect(notificationChannelSchema.options).toEqual([...CONTRACT_CHANNELS]);
    expect([...NOTIFICATION_CATEGORIES]).toEqual([...CONTRACT_CATEGORIES]);
    expect(notificationCategorySchema.options).toEqual([...CONTRACT_CATEGORIES]);
    expect(NOTIFICATION_PREFERENCE_CHANNEL).toBe("IN_APP");
  });

  it.each(CONTRACT_STATUSES)("accepts documented status %s", (status) => {
    expect(notificationStatusSchema.parse(status)).toBe(status);
    expect(parseNotificationStatus(status.toLowerCase())).toBe(status);
  });

  it.each(UNDOCUMENTED_STATUSES)("rejects undocumented status %s", (status) => {
    expect(notificationStatusSchema.safeParse(status).success).toBe(false);
    expect(parseNotificationStatus(status)).toBeUndefined();
  });

  it.each(UNDOCUMENTED_CHANNELS)("rejects undocumented channel %s", (channel) => {
    expect(notificationChannelSchema.safeParse(channel).success).toBe(false);
    expect(parseNotificationChannel(channel)).toBeUndefined();
  });

  it.each(UNDOCUMENTED_CATEGORIES)(
    "rejects undocumented category %s",
    (category) => {
      expect(notificationCategorySchema.safeParse(category).success).toBe(false);
    },
  );
});

describe("notification payloads", () => {
  it("parses a documented GET /admin/notifications row", () => { // pragma: allowlist secret
    expect(
      adminNotificationSchema.parse({ // pragma: allowlist secret
        id: "ntf_1",
        userId: "user_1",
        channel: "IN_APP",
        status: "QUEUED",
        subject: "License approved",
      }),
    ).toMatchObject({ id: "ntf_1", status: "QUEUED" });
  });

  it("rejects a notification payload missing id", () => {
    expect(safeParseAdminNotification({ status: "QUEUED" }).success).toBe(false); // pragma: allowlist secret
  });

  it("parses documented GET /admin/notifications/metrics fields", () => { // pragma: allowlist secret
    expect(
      adminNotificationMetricsSchema.parse({ // pragma: allowlist secret
        queuedCount: 3,
        failedCount: 1,
        oldestQueuedAgeSeconds: 40,
      }),
    ).toMatchObject({ queuedCount: 3, failedCount: 1 });
  });

  it("parses a documented preference row", () => {
    expect(
      notificationPreferenceSchema.parse({
        channel: "IN_APP",
        category: "licensing",
        enabled: true,
        quietHoursStart: "22:00",
        quietHoursEnd: "06:00",
      }),
    ).toMatchObject({ channel: "IN_APP", category: "licensing" });
  });
});

describe("saveNotificationPreferenceInputSchema", () => {
  it("accepts documented PUT /users/me/notification-preferences fields", () => {
    expect(
      saveNotificationPreferenceInputSchema.parse({
        channel: "IN_APP",
        category: "stamps",
        enabled: false,
        quietHoursStart: null,
        quietHoursEnd: null,
      }),
    ).toMatchObject({ channel: "IN_APP", category: "stamps" });
  });

  it("rejects undocumented preference channel or category", () => {
    expect(
      safeParseSaveNotificationPreferenceInput({
        channel: "EMAIL",
        category: "stamps",
        enabled: true,
      }).success,
    ).toBe(false);
    expect(
      safeParseSaveNotificationPreferenceInput({
        channel: "IN_APP",
        category: "billing",
        enabled: true,
      }).success,
    ).toBe(false);
  });
});

describe("listAdminNotificationsQuerySchema", () => { // pragma: allowlist secret
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListAdminNotificationsQuery({})).toEqual({ // pragma: allowlist secret
      page: 1,
      limit: 20,
      pageSize: 20,
      status: undefined,
      channel: undefined,
    });
  });

  it("accepts page, limit, status, and channel", () => {
    expect(
      listAdminNotificationsQuerySchema.parse({ // pragma: allowlist secret
        page: "2",
        limit: "50",
        status: "failed",
        channel: "in_app",
      }),
    ).toEqual({
      page: 2,
      limit: 50,
      pageSize: 50,
      status: "FAILED",
      channel: "IN_APP",
    });
  });

  it.each(UNDOCUMENTED_LIST_FILTERS)(
    "rejects undocumented admin notification list filter %j", // pragma: allowlist secret
    (filter) => {
      expect(safeParseListAdminNotificationsQuery(filter).success).toBe(false); // pragma: allowlist secret
    },
  );

  it("rejects undocumented status and channel filters", () => {
    expect(
      safeParseListAdminNotificationsQuery({ status: "PENDING" }).success, // pragma: allowlist secret
    ).toBe(false);
    expect(
      safeParseListAdminNotificationsQuery({ channel: "WEBHOOK" }).success, // pragma: allowlist secret
    ).toBe(false);
  });

  it("rejects page below 1 and limit above 100", () => {
    expect(safeParseListAdminNotificationsQuery({ page: 0 }).success).toBe( // pragma: allowlist secret
      false,
    );
    expect(safeParseListAdminNotificationsQuery({ limit: 101 }).success).toBe( // pragma: allowlist secret
      false,
    );
  });
});

describe("notification ops list URL parser", () => {
  it("drops undocumented URL filters and defaults pagination", () => {
    expect(
      parseNotificationOpsListUrlQuery({
        status: "PENDING",
        channel: "WEBHOOK",
      }),
    ).toEqual({
      page: 1,
      pageSize: 20,
      limit: 20,
      status: undefined,
      channel: undefined,
    });
  });
});

describe("notification permission gates", () => {
  it("locks notification:manage and notification:read", () => {
    expect(NOTIFICATION_MANAGE_PERMISSION).toBe("notification:manage");
    expect(NOTIFICATION_READ_PERMISSION).toBe("notification:read");
    expect(canManageNotifications(actor(["notification:manage"]))).toBe(true);
    expect(canReadNotifications(actor(["notification:read"]))).toBe(true);
    expect(canManageNotifications(actor(["notification:read"]))).toBe(false);
    expect(canReadNotifications(actor(["report:read"]))).toBe(false);
  });
});
