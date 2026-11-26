import { describe, expect, it } from "vitest";
import { isNotificationUnread } from "@/lib/notifications";

describe("isNotificationUnread", () => {
  it("treats delivered rows without readAt as unread", () => {
    expect(isNotificationUnread({ status: "DELIVERED", readAt: null })).toBe(true);
    expect(isNotificationUnread({ status: "DELIVERED" })).toBe(true);
    expect(isNotificationUnread({})).toBe(true);
  });

  it("treats readAt or READ status as read", () => {
    expect(
      isNotificationUnread({
        status: "DELIVERED",
        readAt: "2026-11-26T00:00:00.000Z",
      }),
    ).toBe(false);
    expect(isNotificationUnread({ status: "READ", readAt: null })).toBe(false);
  });

  it("does not count queued or failed rows as unread badge state", () => {
    expect(isNotificationUnread({ status: "QUEUED", readAt: null })).toBe(false);
    expect(isNotificationUnread({ status: "FAILED", readAt: null })).toBe(false);
    expect(isNotificationUnread({ status: "CANCELLED", readAt: null })).toBe(false);
  });
});
