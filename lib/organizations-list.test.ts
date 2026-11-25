import { describe, expect, it } from "vitest";
import {
  ORGANIZATION_LIST_STATUSES,
  parseOrganizationListStatus,
} from "@/lib/organizations-list";

describe("parseOrganizationListStatus", () => {
  it("accepts gateway enum members", () => {
    expect(parseOrganizationListStatus("active")).toBe("ACTIVE");
    expect(parseOrganizationListStatus("DRAFT")).toBe("DRAFT");
  });

  it("rejects values that are not OrganizationStatus members", () => {
    expect(parseOrganizationListStatus("REGISTERED")).toBeUndefined();
    expect(parseOrganizationListStatus("PENDING")).toBeUndefined();
    expect(parseOrganizationListStatus("VERIFIED")).toBeUndefined();
    expect(parseOrganizationListStatus("")).toBeUndefined();
    expect(parseOrganizationListStatus(undefined)).toBeUndefined();
  });

  it("does not include removed aliases in the facet list", () => {
    expect(ORGANIZATION_LIST_STATUSES).not.toContain("REGISTERED");
    expect(ORGANIZATION_LIST_STATUSES).not.toContain("PENDING");
    expect(ORGANIZATION_LIST_STATUSES).not.toContain("VERIFIED");
  });
});
