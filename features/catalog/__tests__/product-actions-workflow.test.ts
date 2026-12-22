import { describe, expect, it } from "vitest";
import { productActions } from "@/features/workflows/workflow";

describe("productActions contract workflow", () => {
  it("lets DRAFT submit", () => {
    expect(productActions("DRAFT").submit).toBe(true);
    expect(productActions("draft").submit).toBe(true);
    expect(productActions("DRAFT").approve).toBe(false);
  });

  it("lets PENDING_APPROVAL approve and reject (OpenAPI: approve/reject a pending product)", () => {
    expect(productActions("PENDING_APPROVAL").approve).toBe(true);
    expect(productActions("PENDING_APPROVAL").reject).toBe(true);
  });

  it("does not treat SUBMITTED or UNDER_REVIEW as product statuses", () => {
    for (const status of ["SUBMITTED", "UNDER_REVIEW"]) {
      expect(productActions(status).approve).toBe(false);
      expect(productActions(status).reject).toBe(false);
    }
  });

  it("lets ACTIVE suspend or discontinue", () => {
    const actions = productActions("ACTIVE");
    expect(actions.suspend).toBe(true);
    expect(actions.discontinue).toBe(true);
    expect(actions.submit).toBe(false);
  });

  it("lets SUSPENDED discontinue", () => {
    expect(productActions("SUSPENDED").discontinue).toBe(true);
    expect(productActions("SUSPENDED").suspend).toBe(false);
  });

  it("does not unlock lifecycle actions for undocumented statuses", () => {
    const actions = productActions("APPLICATION");
    expect(actions.submit).toBe(false);
    expect(actions.approve).toBe(false);
    expect(actions.reject).toBe(false);
    expect(actions.suspend).toBe(false);
    expect(actions.discontinue).toBe(false);
  });
});
