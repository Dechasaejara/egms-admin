import { describe, expect, it } from "vitest";
import { issuedLicenseActions, licenseApplicationActions } from "@/features/workflows/workflow";

describe("licenseApplicationActions contract workflow", () => {
  it("lets DRAFT submit or withdraw", () => {
    expect(licenseApplicationActions("DRAFT").submit).toBe(true);
    expect(licenseApplicationActions("draft").withdraw).toBe(true);
    expect(licenseApplicationActions("DRAFT").approve).toBe(false);
    expect(licenseApplicationActions("").submit).toBe(true);
  });

  it("lets SUBMITTED review, approve, reject, or withdraw", () => {
    const actions = licenseApplicationActions("SUBMITTED");
    expect(actions.review).toBe(true);
    expect(actions.approve).toBe(true);
    expect(actions.reject).toBe(true);
    expect(actions.withdraw).toBe(true);
    expect(actions.submit).toBe(false);
  });

  it("lets PAYMENT_VERIFIED review or approve", () => {
    const actions = licenseApplicationActions("PAYMENT_VERIFIED");
    expect(actions.review).toBe(true);
    expect(actions.approve).toBe(true);
    expect(actions.reject).toBe(false);
    expect(actions.withdraw).toBe(false);
  });

  it("lets UNDER_REVIEW approve or reject", () => {
    const actions = licenseApplicationActions("UNDER_REVIEW");
    expect(actions.approve).toBe(true);
    expect(actions.reject).toBe(true);
    expect(actions.review).toBe(false);
    expect(actions.submit).toBe(false);
  });

  it("does not unlock lifecycle actions for undocumented statuses", () => {
    const actions = licenseApplicationActions("ACTIVE");
    expect(actions.submit).toBe(false);
    expect(actions.review).toBe(false);
    expect(actions.approve).toBe(false);
    expect(actions.reject).toBe(false);
    expect(actions.withdraw).toBe(false);
  });
});

describe("issuedLicenseActions contract workflow", () => {
  it("lets ACTIVE or ISSUED renew, suspend, or revoke", () => {
    for (const status of ["ACTIVE", "ISSUED"] as const) {
      const actions = issuedLicenseActions(status);
      expect(actions.renew).toBe(true);
      expect(actions.suspend).toBe(true);
      expect(actions.revoke).toBe(true);
    }
  });

  it("lets EXPIRED renew", () => {
    const actions = issuedLicenseActions("EXPIRED");
    expect(actions.renew).toBe(true);
    expect(actions.suspend).toBe(false);
    expect(actions.revoke).toBe(false);
  });

  it("lets SUSPENDED revoke", () => {
    const actions = issuedLicenseActions("SUSPENDED");
    expect(actions.revoke).toBe(true);
    expect(actions.renew).toBe(false);
    expect(actions.suspend).toBe(false);
  });

  it("does not unlock lifecycle actions for undocumented statuses", () => {
    const actions = issuedLicenseActions("DRAFT");
    expect(actions.renew).toBe(false);
    expect(actions.suspend).toBe(false);
    expect(actions.revoke).toBe(false);
  });
});
