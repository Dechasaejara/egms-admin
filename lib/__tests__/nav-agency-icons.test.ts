import { describe, expect, it } from "vitest";
import { SHELL_NAV_ICON, shellNavIcon } from "@/lib/nav-agency";

describe("shellNavIcon", () => {
  it("maps every top-level EGMS group to a distinct DS icon", () => {
    const topLevel = [
      "overview",
      "org",
      "stamp",
      "facility",
      "audit",
      "ref",
      "users",
      "settings",
    ];
    const mapped = topLevel.map(shellNavIcon);
    expect(new Set(mapped).size).toBe(topLevel.length);
    for (const name of mapped) {
      expect(name).not.toBe("");
    }
  });

  it("keeps known aliases stable", () => {
    expect(SHELL_NAV_ICON.org).toBe("grid");
    expect(SHELL_NAV_ICON.stamp).toBe("layers");
    expect(SHELL_NAV_ICON.audit).toBe("shield");
    expect(SHELL_NAV_ICON.ref).toBe("file");
    expect(shellNavIcon("settings")).toBe("settings");
  });
});
