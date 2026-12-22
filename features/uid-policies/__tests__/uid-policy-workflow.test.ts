import { describe, expect, it } from "vitest";
import { uidPolicyActions } from "@/features/workflows/workflow";

describe("uidPolicyActions contract workflow", () => {
  it("lets DRAFT validate, preview, and submit", () => {
    const actions = uidPolicyActions("DRAFT");
    expect(actions.validate).toBe(true);
    expect(actions.preview).toBe(true);
    expect(actions.submit).toBe(true);
    expect(actions.approve).toBe(false);
    expect(actions.activate).toBe(false);
    expect(actions.retire).toBe(false);
  });

  it("lets PENDING_APPROVAL approve before approvedAt", () => {
    const actions = uidPolicyActions("PENDING_APPROVAL");
    expect(actions.approve).toBe(true);
    expect(actions.activate).toBe(false);
    expect(actions.submit).toBe(false);
  });

  it("lets PENDING_APPROVAL activate after approvedAt", () => {
    const actions = uidPolicyActions("PENDING_APPROVAL", "2026-01-01T00:00:00.000Z");
    expect(actions.approve).toBe(false);
    expect(actions.activate).toBe(true);
  });

  it("lets ACTIVE retire", () => {
    const actions = uidPolicyActions("ACTIVE");
    expect(actions.retire).toBe(true);
    expect(actions.submit).toBe(false);
    expect(actions.activate).toBe(false);
  });

  it("does not unlock lifecycle actions for undocumented statuses", () => {
    const actions = uidPolicyActions("APPROVED");
    expect(actions.validate).toBe(false);
    expect(actions.preview).toBe(false);
    expect(actions.submit).toBe(false);
    expect(actions.approve).toBe(false);
    expect(actions.activate).toBe(false);
    expect(actions.retire).toBe(false);
  });
});
