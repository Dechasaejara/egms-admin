import { describe, expect, it } from "vitest";
import {
  ONBOARDING_PERMISSIONS,
  ORGANIZATION_TYPES,
  organizationTypeSchema,
  parseOnboardOrganizationInput,
  safeParseOnboardOrganizationInput,
} from "@/features/onboarding/schemas";
import { canCreateOrganization } from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/api/types";

const CONTRACT_ORGANIZATION_TYPES = ["MANUFACTURER", "IMPORTER"] as const;
const UNDOCUMENTED_ORGANIZATION_TYPES = [
  "DISTRIBUTOR",
  "WHOLESALE",
  "RETAIL",
  "OTHER",
] as const;

function actor(permissions: string[]): AuthUser {
  return {
    id: "user_1",
    email: "ops@example.test",
    username: "ops",
    userType: "PLATFORM_ADMIN",
    permissions,
  } as AuthUser;
}

describe("onboarding organization type schema", () => {
  it("locks create types from lib/api/types ORGANIZATION_TYPES", () => {
    expect([...ORGANIZATION_TYPES]).toEqual([...CONTRACT_ORGANIZATION_TYPES]);
    expect(organizationTypeSchema.options).toEqual([
      ...CONTRACT_ORGANIZATION_TYPES,
    ]);
  });

  it.each(CONTRACT_ORGANIZATION_TYPES)("accepts documented type %s", (type) => {
    expect(organizationTypeSchema.parse(type)).toBe(type);
  });

  it.each(UNDOCUMENTED_ORGANIZATION_TYPES)(
    "rejects undocumented type %s",
    (type) => {
      expect(organizationTypeSchema.safeParse(type).success).toBe(false);
    },
  );
});

describe("onboarding create input schema", () => {
  it("accepts documented organization create fields", () => {
    expect(
      parseOnboardOrganizationInput({
        organizationType: "MANUFACTURER",
        legalNameEn: "Acme",
        legalNameAm: "አክሜ",
        tin: "0001234567",
      }).tin,
    ).toBe("0001234567");
  });

  it("rejects undocumented organization types and missing required fields", () => {
    expect(
      safeParseOnboardOrganizationInput({
        organizationType: "DISTRIBUTOR",
        legalNameEn: "Acme",
        legalNameAm: "አክሜ",
        tin: "0001234567",
      }).success,
    ).toBe(false);
    expect(
      safeParseOnboardOrganizationInput({
        organizationType: "IMPORTER",
        legalNameEn: "Acme",
        legalNameAm: "አክሜ",
      }).success,
    ).toBe(false);
  });
});

describe("onboarding permission gates", () => {
  it("locks /auth/me codes used by the onboarding slice", () => {
    expect(ONBOARDING_PERMISSIONS).toEqual({
      create: "organization:create",
    });
  });

  it("requires organization:create", () => {
    expect(canCreateOrganization(actor(["organization:create"]))).toBe(true);
    expect(canCreateOrganization(actor(["organization:read"]))).toBe(false);
  });
});
