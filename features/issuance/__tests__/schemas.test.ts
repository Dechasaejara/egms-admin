import { describe, expect, it } from "vitest";
import {
  DOTCODE_ISSUANCE_DISABLED_MODES,
  DOTCODE_ISSUANCE_MODES,
  dotcodeIssuanceModeSchema,
  dotcodeStatusSchema,
  parseDotcodeStatus,
  safeParseDotcodeIssuanceMode,
  safeParseDotcodeStatus,
} from "@/features/issuance/schemas";
import { dotcodeIssuanceMode, isDotcodeIssuanceEnabled } from "@/lib/dotcode-issuance";

const CONTRACT_ISSUANCE_MODES = ["off", "disabled", "none", "lab", "hsm"] as const;
const UNDOCUMENTED_ISSUANCE_MODES = ["prod", "software", "HSM", "LAB", "on"] as const;

describe("dotcode issuance mode schema", () => {
  it("locks documented issuance modes from the live issuance helper", () => {
    expect(dotcodeIssuanceModeSchema.options).toEqual([...CONTRACT_ISSUANCE_MODES]);
    expect([...DOTCODE_ISSUANCE_MODES]).toEqual([...CONTRACT_ISSUANCE_MODES]);
    expect([...DOTCODE_ISSUANCE_DISABLED_MODES]).toEqual(["off", "disabled", "none"]);
  });

  it.each(CONTRACT_ISSUANCE_MODES)("accepts documented mode %s", (mode) => {
    expect(dotcodeIssuanceModeSchema.parse(mode)).toBe(mode);
  });

  it.each(UNDOCUMENTED_ISSUANCE_MODES)("rejects undocumented mode %s", (mode) => {
    expect(safeParseDotcodeIssuanceMode(mode).success).toBe(false);
  });
});

describe("dotcode status schema", () => {
  it("parses documented GET /admin/dotcode/status fields", () => {
    expect(
      parseDotcodeStatus({
        mode: "hsm",
        issuance: "hsm",
        nodeEnv: "production",
        labAllowed: false,
        hsmReady: true,
        keysFromEnv: false,
        syncGenerateCap: 50,
        offlineQrVerify: true,
      }),
    ).toMatchObject({
      mode: "hsm",
      hsmReady: true,
      syncGenerateCap: 50,
    });
  });

  it("rejects a non-object status payload", () => {
    expect(safeParseDotcodeStatus("hsm").success).toBe(false);
    expect(dotcodeStatusSchema.safeParse(null).success).toBe(false);
  });
});

describe("live issuance helper contract", () => {
  it("treats off/disabled/none as not ready", () => {
    expect(isDotcodeIssuanceEnabled({ issuance: "off" })).toBe(false);
    expect(isDotcodeIssuanceEnabled({ mode: "disabled" })).toBe(false);
    expect(isDotcodeIssuanceEnabled({ issuance: "none" })).toBe(false);
  });

  it("requires labAllowed for lab mode and hsmReady for hsm mode", () => {
    expect(isDotcodeIssuanceEnabled({ issuance: "lab", labAllowed: false })).toBe(false);
    expect(isDotcodeIssuanceEnabled({ issuance: "lab" })).toBe(true);
    expect(isDotcodeIssuanceEnabled({ issuance: "hsm", hsmReady: true })).toBe(true);
    expect(isDotcodeIssuanceEnabled({ issuance: "hsm", hsmReady: false })).toBe(false);
  });

  it("prefers issuance over mode when reading the live status", () => {
    expect(dotcodeIssuanceMode({ issuance: "HSM", mode: "lab" })).toBe("hsm");
  });
});
