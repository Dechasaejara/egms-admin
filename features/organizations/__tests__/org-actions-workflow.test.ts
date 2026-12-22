import { describe, expect, it } from "vitest";
import { orgActions } from "@/features/workflows/workflow";

describe("orgActions contract workflow", () => {
  it("lets APPLICATION submit registration", () => {
    expect(orgActions("APPLICATION").submit).toBe(true);
    expect(orgActions("application").submit).toBe(true);
  });

  it("lets APPLICATION submit KYC when KYC is not started or rejected", () => {
    expect(orgActions("APPLICATION", "NOT_STARTED").submitKyc).toBe(true);
    expect(orgActions("APPLICATION", "REJECTED").submitKyc).toBe(true);
    expect(orgActions("APPLICATION").submitKyc).toBe(true);
  });

  it("lets PENDING_VERIFICATION with VERIFIED KYC approve", () => {
    expect(orgActions("PENDING_VERIFICATION", "VERIFIED").approve).toBe(true);
  });

  it("does not approve PENDING_VERIFICATION until KYC is VERIFIED", () => {
    expect(orgActions("PENDING_VERIFICATION", "PENDING").approve).toBe(false);
    expect(orgActions("PENDING_VERIFICATION", "NOT_STARTED").approve).toBe(false);
    expect(orgActions("PENDING_VERIFICATION").approve).toBe(false);
  });

  it("lets PENDING KYC verify or reject", () => {
    expect(orgActions("PENDING_VERIFICATION", "PENDING").verifyKyc).toBe(true);
    expect(orgActions("PENDING_VERIFICATION", "PENDING").rejectKyc).toBe(true);
    expect(orgActions("APPLICATION", "PENDING").verifyKyc).toBe(true);
    expect(orgActions("APPLICATION", "PENDING").rejectKyc).toBe(true);
  });

  it("lets ACTIVE suspend or close", () => {
    const actions = orgActions("ACTIVE", "VERIFIED");
    expect(actions.suspend).toBe(true);
    expect(actions.close).toBe(true);
    expect(actions.reactivate).toBe(false);
    expect(actions.approve).toBe(false);
    expect(actions.submit).toBe(false);
  });

  it("lets SUSPENDED reactivate or close", () => {
    const actions = orgActions("SUSPENDED", "VERIFIED");
    expect(actions.reactivate).toBe(true);
    expect(actions.close).toBe(true);
    expect(actions.suspend).toBe(false);
    expect(actions.approve).toBe(false);
  });

  it.each(["DRAFT", "SUBMITTED", "PENDING_KYC", "KYC_VERIFIED", "REGISTERED"])(
    "does not unlock contract actions from stale status %s",
    (status) => {
      const actions = orgActions(status);
      expect(actions.submit).toBe(false);
      expect(actions.submitKyc).toBe(false);
      expect(actions.verifyKyc).toBe(false);
      expect(actions.rejectKyc).toBe(false);
      expect(actions.approve).toBe(false);
      expect(actions.suspend).toBe(false);
      expect(actions.reactivate).toBe(false);
      expect(actions.close).toBe(false);
    },
  );

  it("does not treat SUBMITTED as a KYC-pending unlock", () => {
    const actions = orgActions("SUBMITTED", "PENDING");
    expect(actions.submitKyc).toBe(false);
    expect(actions.approve).toBe(false);
    expect(actions.verifyKyc).toBe(true);
    expect(actions.rejectKyc).toBe(true);
  });
});
