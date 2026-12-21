import { describe, expect, it } from "vitest";
import {
  ORGANIZATION_MEMBER_STATUSES,
  ORGANIZATION_TYPES,
  createOrganizationInputSchema,
  createOrganizationMemberInputSchema,
  organizationMemberStatusSchema,
  organizationTypeSchema,
  reviewOrganizationKycInputSchema,
  updateOrganizationInputSchema,
  updateOrganizationMemberInputSchema,
} from "@/features/organizations/schemas";
import { OPENAPI_DTOS, OPENAPI_ENUMS } from "@/lib/test/openapi-contract";
import { expectSchemaMatchesDto } from "@/lib/test/openapi-helpers";

describe("organizations vs OpenAPI", () => {
  it("locks CreateOrganizationDto.organizationType", () => {
    const expected = OPENAPI_ENUMS["CreateOrganizationDto.organizationType"];
    expect(expected).toEqual(["MANUFACTURER", "IMPORTER"]);
    expect([...ORGANIZATION_TYPES]).toEqual(expected);
    expect(organizationTypeSchema.options).toEqual(expected);
  });

  it("locks UpdateOrganizationMemberDto.status", () => {
    const expected = OPENAPI_ENUMS["UpdateOrganizationMemberDto.status"];
    expect(expected).toEqual(["ACTIVE", "SUSPENDED"]);
    expect([...ORGANIZATION_MEMBER_STATUSES]).toEqual(expected);
    expect(organizationMemberStatusSchema.options).toEqual(expected);
  });

  it.each([
    ["CreateOrganizationDto", createOrganizationInputSchema],
    ["UpdateOrganizationDto", updateOrganizationInputSchema],
    ["ReviewKycDto", reviewOrganizationKycInputSchema],
    ["CreateOrganizationMemberDto", createOrganizationMemberInputSchema],
    ["UpdateOrganizationMemberDto", updateOrganizationMemberInputSchema],
  ] as const)("%s keys and required fields match the schema", (dto, schema) => {
    expectSchemaMatchesDto(schema, OPENAPI_DTOS[dto]);
  });

  it("rejects fields UpdateOrganizationDto does not define", () => {
    for (const key of ["organizationType", "tin", "registrationNumber", "regionId"]) {
      expect(
        updateOrganizationInputSchema.safeParse({ legalNameEn: "A", [key]: "x" })
          .success,
      ).toBe(false);
    }
  });

  it("rejects member statuses outside ACTIVE and SUSPENDED", () => {
    for (const status of ["INVITED", "REMOVED", "INACTIVE", "ARCHIVED"]) {
      expect(
        updateOrganizationMemberInputSchema.safeParse({ status }).success,
      ).toBe(false);
    }
  });

  it("requires username, firstName, lastName, and roleCode to invite a member", () => {
    expect(
      createOrganizationMemberInputSchema.safeParse({ userId: "u1", roleCode: "R" })
        .success,
    ).toBe(false);
    expect(
      createOrganizationMemberInputSchema.safeParse({
        username: "abebe",
        firstName: "Abebe",
        lastName: "Kebede",
        roleCode: "ORG_ADMIN",  // pragma: allowlist secret
      }).success,
    ).toBe(true);
  });
});
