import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const tabModule = await import(
  pathToFileURL(
    resolve(
      __dirname,
      "../../../node_modules/@dechasaejara/react/dist/esm/admin-ui/select-detail-tab.js", // pragma: allowlist secret
    ),
  ).href
);
const { DETAIL_TAB_EVENT, selectDetailTab } = tabModule as {
  DETAIL_TAB_EVENT: string;
  selectDetailTab: (tabId: string) => void;
};

describe("selectDetailTab", () => {
  it("exposes the shared tab-select event name", () => {
    expect(DETAIL_TAB_EVENT).toBe("egms:detail-tab-select");
  });

  it("dispatches a CustomEvent when window is available", () => {
    const dispatchEvent = vi.fn();
    vi.stubGlobal("window", { dispatchEvent });
    selectDetailTab("facility-lines");
    expect(dispatchEvent).toHaveBeenCalledTimes(1);
    const event = dispatchEvent.mock.calls[0][0] as CustomEvent<{ tabId: string }>;
    expect(event.type).toBe(DETAIL_TAB_EVENT);
    expect(event.detail).toEqual({ tabId: "facility-lines" });
    vi.unstubAllGlobals();
  });

  it("ignores empty tab ids", () => {
    const dispatchEvent = vi.fn();
    vi.stubGlobal("window", { dispatchEvent });
    selectDetailTab("");
    expect(dispatchEvent).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe("MoR stitch tokens", () => {
  it("exports the upgraded Ministry of Revenues brand values", () => {
    const css = readFileSync(
      resolve(__dirname, "../../../components/ds-next/tokens.css"),
      "utf8",
    );
    expect(css).toContain("--stitch-logo-blue: #0374bb");
    expect(css).toContain("--stitch-logo-gold: #f8b117");
    expect(css).toContain("--stitch-ink: #021d33");
    expect(css).toContain("--stitch-success: #006a63");
    expect(css).toContain('"Sora"');
    expect(css).toContain('"DM Sans"');
    expect(css).toContain("--stitch-radius-2xl: 16px");
    expect(css).toContain("--stitch-on-logo-blue: #ffffff");
    expect(css).toContain("--stitch-login-surface: #051322");
    expect(css).toContain("--stitch-shadow-2xl:");
  });
});
