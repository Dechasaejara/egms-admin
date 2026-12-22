import { describe, expect, it } from "vitest";
import {
  DISTRIBUTION_PARTNER_STATUSES,
  DISTRIBUTION_PARTNER_TYPES,
  DISTRIBUTION_PERMISSIONS,
  createDistributionPartnerInputSchema,
  distributionPartnerSchema,
  distributionPartnerStatusSchema,
  distributionPartnerTypeSchema,
  listDistributionPartnersQuerySchema,
  parseListDistributionPartnersQuery,
  safeParseCreateDistributionPartnerInput,
  safeParseListDistributionPartnersQuery,
} from "@/features/distribution/schemas";
import {
  parseDistributionListUrlQuery,
  parseDistributionPartnerListStatus,
} from "@/features/distribution/schemas";
import {
  canCreateDistribution,
  canReadDistribution,
  canUpdateDistribution,
} from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/api/types";

const CONTRACT_PARTNER_TYPES = ["DISTRIBUTOR", "AGENT"] as const;
const UNDOCUMENTED_PARTNER_TYPES = [
  "WHOLESALE",
  "RETAIL",
  "MANUFACTURER",
  "IMPORTER",
] as const;

const CONTRACT_PARTNER_STATUSES = ["ACTIVE", "SUSPENDED", "ARCHIVED"] as const;
const UNDOCUMENTED_PARTNER_STATUSES = [
  "DRAFT",
  "PENDING",
  "INACTIVE",
  "CLOSED",
] as const;

function actor(permissions: string[]): AuthUser {
  return {
    id: "user_1",
    email: "ops@example.test",
    username: "ops",
    userType: "PLATFORM_ADMIN", // pragma: allowlist secret
    permissions,
  } as AuthUser;
}

describe("distribution partner type schema", () => {
  it("locks partner types sent by the live create form", () => {
    expect([...DISTRIBUTION_PARTNER_TYPES]).toEqual([...CONTRACT_PARTNER_TYPES]);
    expect(distributionPartnerTypeSchema.options).toEqual([
      ...CONTRACT_PARTNER_TYPES,
    ]);
  });

  it.each(CONTRACT_PARTNER_TYPES)("accepts documented type %s", (type) => {
    expect(distributionPartnerTypeSchema.parse(type)).toBe(type);
  });

  it.each(UNDOCUMENTED_PARTNER_TYPES)("rejects undocumented type %s", (type) => {
    expect(distributionPartnerTypeSchema.safeParse(type).success).toBe(false);
  });
});

describe("distribution partner status schema", () => {
  it("locks lifecycle statuses used by set-status", () => {
    expect([...DISTRIBUTION_PARTNER_STATUSES]).toEqual([
      ...CONTRACT_PARTNER_STATUSES,
    ]);
  });

  it.each(CONTRACT_PARTNER_STATUSES)("accepts documented status %s", (status) => {
    expect(distributionPartnerStatusSchema.parse(status)).toBe(status);
    expect(parseDistributionPartnerListStatus(status)).toBe(status);
  });

  it.each(UNDOCUMENTED_PARTNER_STATUSES)(
    "rejects undocumented status %s",
    (status) => {
      expect(distributionPartnerStatusSchema.safeParse(status).success).toBe(
        false,
      );
      expect(parseDistributionPartnerListStatus(status)).toBeUndefined();
    },
  );
});

describe("distribution list query schema", () => {
  it("defaults page/limit to 1/20", () => {
    expect(parseListDistributionPartnersQuery({})).toEqual({
      organizationId: undefined,
      status: undefined,
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("maps pageSize onto the wire limit", () => {
    expect(
      listDistributionPartnersQuerySchema.parse({ page: 2, pageSize: 50 }),
    ).toMatchObject({ page: 2, limit: 50, pageSize: 50 });
  });

  it("rejects undocumented status filters and oversized limits", () => {
    expect(
      safeParseListDistributionPartnersQuery({ status: "PENDING" }).success,
    ).toBe(false);
    expect(safeParseListDistributionPartnersQuery({ limit: 101 }).success).toBe(
      false,
    );
  });

  it("parses URL query through list-query helpers", () => {
    expect(
      parseDistributionListUrlQuery({
        organizationId: "org_1",
        status: "suspended",
        page: "2",
        pageSize: "10",
      }),
    ).toMatchObject({
      organizationId: "org_1",
      status: "SUSPENDED",
      page: 2,
      pageSize: 10,
    });
  });
});

describe("distribution create input schema", () => {
  it("accepts documented create fields", () => {
    expect(
      createDistributionPartnerInputSchema.parse({
        organizationId: "org_1",
        code: "DST-1",
        nameEn: "North",
        nameAm: "ሰሜን",
        type: "DISTRIBUTOR",
      }).type,
    ).toBe("DISTRIBUTOR");
  });

  it("rejects undocumented create types", () => {
    expect(
      safeParseCreateDistributionPartnerInput({
        organizationId: "org_1",
        code: "DST-1",
        nameEn: "North",
        nameAm: "ሰሜን",
        type: "RETAIL",
      }).success,
    ).toBe(false);
  });

  it("accepts a documented partner record", () => {
    expect(
      distributionPartnerSchema.parse({
        id: "ptr_1",
        code: "DST-1",
        type: "AGENT",
        status: "ACTIVE",
      }).id,
    ).toBe("ptr_1");
  });
});

describe("distribution permission gates", () => {
  it("locks /auth/me codes used by the distribution slice", () => {
    expect(DISTRIBUTION_PERMISSIONS).toEqual({
      read: "distribution:read",
      create: "distribution:create",
      update: "distribution:update",
    });
  });

  it("reads with distribution:read or distribution:create", () => {
    expect(canReadDistribution(actor(["distribution:read"]))).toBe(true);
    expect(canReadDistribution(actor(["distribution:create"]))).toBe(true);
    expect(canReadDistribution(actor(["trace:read"]))).toBe(false);
    expect(canCreateDistribution(actor(["distribution:create"]))).toBe(true);
    expect(canUpdateDistribution(actor(["distribution:update"]))).toBe(true);
  });
});
