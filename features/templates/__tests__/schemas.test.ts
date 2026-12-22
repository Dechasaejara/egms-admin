import { describe, expect, it } from "vitest";
import { NOTIFICATION_CHANNELS } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions"; // pragma: allowlist secret
import type { AuthUser } from "@/lib/api/types";
import { parseTemplatesListUrlQuery } from "@/features/templates/schemas";
import {
  NOTIFICATION_TEMPLATE_STATUSES,
  TEMPLATE_PERMISSION,
  listTemplatesQuerySchema,
  notificationChannelSchema,
  notificationTemplateSchema,
  notificationTemplateStatusSchema,
  parseListTemplatesQuery,
  safeParseListTemplatesQuery,
  safeParseNotificationTemplate,
  safeParseUpsertNotificationTemplateInput,
  upsertNotificationTemplateInputSchema,
} from "@/features/templates/schemas";

const CONTRACT_CHANNELS = ["SMS", "EMAIL", "PUSH", "USSD", "IN_APP"] as const;
const CONTRACT_TEMPLATE_STATUSES = ["ACTIVE", "INACTIVE", "SUSPENDED", "ARCHIVED", "DELETED"] as const;
const UNDOCUMENTED_CHANNELS = ["WEBHOOK", "WHATSAPP", "FAX"] as const;
const UNDOCUMENTED_TEMPLATE_STATUSES = ["DRAFT", "RETIRED"] as const;
const UNDOCUMENTED_LIST_FILTERS = [
  { channel: "IN_APP" },
  { status: "ACTIVE" },
  { languageId: "lang_1" },
  { q: "otp" },
] as const;

const documentedTemplate = {
  code: "OTP",
  name: "OTP",
  channel: "IN_APP",
  languageId: "lang_en",
  body: "Your code is {{code}}",
  status: "ACTIVE",
};

function actor(permissions: string[]): AuthUser {
  return {
    id: "user_1",
    email: "ops@example.test",
    username: "ops",
    userType: "PLATFORM_ADMIN", // pragma: allowlist secret
    permissions,
  } as AuthUser;
}

describe("notification template enums", () => {
  it("locks documented channel and status values", () => {
    expect([...NOTIFICATION_CHANNELS]).toEqual([...CONTRACT_CHANNELS]);
    expect(notificationChannelSchema.options).toEqual([...CONTRACT_CHANNELS]);
    expect([...NOTIFICATION_TEMPLATE_STATUSES]).toEqual([
      ...CONTRACT_TEMPLATE_STATUSES,
    ]);
    expect(notificationTemplateStatusSchema.options).toEqual([
      ...CONTRACT_TEMPLATE_STATUSES,
    ]);
  });

  it.each(CONTRACT_CHANNELS)("accepts documented channel %s", (channel) => {
    expect(notificationChannelSchema.parse(channel)).toBe(channel);
  });

  it.each(UNDOCUMENTED_CHANNELS)("rejects undocumented channel %s", (channel) => {
    expect(notificationChannelSchema.safeParse(channel).success).toBe(false);
  });

  it.each(UNDOCUMENTED_TEMPLATE_STATUSES)(
    "rejects undocumented template status %s",
    (status) => {
      expect(notificationTemplateStatusSchema.safeParse(status).success).toBe(
        false,
      );
    },
  );
});

describe("notificationTemplateSchema", () => {
  it("parses a documented GET /admin/notification-templates row", () => { // pragma: allowlist secret
    expect(notificationTemplateSchema.parse(documentedTemplate)).toMatchObject(
      documentedTemplate,
    );
  });

  it("rejects a payload missing code, name, channel, languageId, or body", () => {
    expect(
      safeParseNotificationTemplate({
        name: "OTP",
        channel: "IN_APP",
        languageId: "lang_en",
        body: "x",
      }).success,
    ).toBe(false);
  });
});

describe("upsertNotificationTemplateInputSchema", () => {
  it("accepts documented PUT /admin/notification-templates fields", () => { // pragma: allowlist secret
    expect(
      upsertNotificationTemplateInputSchema.parse(documentedTemplate),
    ).toMatchObject(documentedTemplate);
  });

  it("rejects undocumented channel or status on upsert", () => {
    expect(
      safeParseUpsertNotificationTemplateInput({
        ...documentedTemplate,
        channel: "WEBHOOK",
      }).success,
    ).toBe(false);
    expect(
      safeParseUpsertNotificationTemplateInput({
        ...documentedTemplate,
        status: "DRAFT",
      }).success,
    ).toBe(false);
  });
});

describe("listTemplatesQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListTemplatesQuery({})).toEqual({
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("accepts page and limit and mirrors limit onto pageSize", () => {
    expect(listTemplatesQuerySchema.parse({ page: "2", limit: "50" })).toEqual({
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it.each(UNDOCUMENTED_LIST_FILTERS)(
    "rejects undocumented template list filter %j",
    (filter) => {
      expect(safeParseListTemplatesQuery(filter).success).toBe(false);
    },
  );

  it("rejects page below 1 and limit above 100", () => {
    expect(safeParseListTemplatesQuery({ page: 0 }).success).toBe(false);
    expect(safeParseListTemplatesQuery({ limit: 101 }).success).toBe(false);
  });
});

describe("templates list URL parser", () => {
  it("defaults page and pageSize", () => {
    expect(parseTemplatesListUrlQuery({})).toEqual({
      page: 1,
      pageSize: 20,
      limit: 20,
    });
  });
});

describe("template permission gate", () => {
  it("locks admin:system for /templates", () => { // pragma: allowlist secret
    expect(TEMPLATE_PERMISSION).toBe("admin:system"); // pragma: allowlist secret
    expect(hasAdminSystem(actor(["admin:system"]))).toBe(true); // pragma: allowlist secret
    expect(hasAdminSystem(actor(["notification:manage"]))).toBe(false); // pragma: allowlist secret
  });
});
