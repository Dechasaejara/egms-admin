import { describe, expect, it } from "vitest";
import {
  createOrganizationInputSchema,
  listOrganizationsQuerySchema,
  organizationKycStatusSchema,
  organizationListStatusSchema,
  organizationSchema,
  organizationTypeSchema,
  parseListOrganizationsQuery,
  safeParseCreateOrganizationInput,
  safeParseListOrganizationsQuery,
} from "@/features/organizations/schemas";

const CONTRACT_ORGANIZATION_STATUSES = [
  "APPLICATION",
  "PENDING_VERIFICATION",
  "ACTIVE",
  "SUSPENDED",
  "CLOSED",
] as const;

const STALE_ORGANIZATION_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "PENDING_KYC",
  "KYC_SUBMITTED",
  "KYC_VERIFIED",
  "PENDING_APPROVAL",
  "REJECTED",
  "REGISTERED",
  "PENDING",
  "VERIFIED",
] as const;

const CONTRACT_KYC_STATUSES = [
  "NOT_STARTED",
  "PENDING",
  "VERIFIED",
  "REJECTED",
] as const;

const STALE_KYC_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "PENDING_KYC",
  "KYC_SUBMITTED",
  "KYC_VERIFIED",
  "APPLICATION",
  "PENDING_VERIFICATION",
] as const;

const CONTRACT_ORGANIZATION_TYPES = ["MANUFACTURER", "IMPORTER"] as const;

const documentedOrganization = {
  id: "org_1",
  organizationType: "MANUFACTURER",
  legalNameEn: "Awash Soft Drinks Factory PLC",
  legalNameAm: "አዋሽ",
  tin: "1000001005",
  status: "ACTIVE",
  kycStatus: "VERIFIED",
};

describe("organization list status schema", () => {
  it("locks documented GET /organizations registration statuses", () => {
    expect(organizationListStatusSchema.options).toEqual([
      ...CONTRACT_ORGANIZATION_STATUSES,
    ]);
  });

  it.each(CONTRACT_ORGANIZATION_STATUSES)(
    "accepts documented status %s",
    (status) => {
      expect(organizationListStatusSchema.parse(status)).toBe(status);
    },
  );

  it.each(STALE_ORGANIZATION_STATUSES)(
    "rejects stale or undocumented status %s",
    (status) => {
      expect(organizationListStatusSchema.safeParse(status).success).toBe(false);
    },
  );
});

describe("organization KYC status schema", () => {
  it("locks documented kycStatus values", () => {
    expect(organizationKycStatusSchema.options).toEqual([...CONTRACT_KYC_STATUSES]);
  });

  it.each(CONTRACT_KYC_STATUSES)("accepts documented KYC status %s", (status) => {
    expect(organizationKycStatusSchema.parse(status)).toBe(status);
  });

  it.each(STALE_KYC_STATUSES)("rejects stale KYC status %s", (status) => {
    expect(organizationKycStatusSchema.safeParse(status).success).toBe(false);
  });
});

describe("organization type schema", () => {
  it("locks GET /organizations/types values", () => {
    expect(organizationTypeSchema.options).toEqual([
      ...CONTRACT_ORGANIZATION_TYPES,
    ]);
  });

  it.each(CONTRACT_ORGANIZATION_TYPES)("accepts documented type %s", (type) => {
    expect(organizationTypeSchema.parse(type)).toBe(type);
  });

  it.each(["DISTRIBUTOR", "MANUFACTURING", "IMPORT", "WHOLESALE", "OTHER"])(
    "rejects undocumented type %s",
    (type) => {
      expect(organizationTypeSchema.safeParse(type).success).toBe(false);
    },
  );
});

describe("organizationSchema", () => {
  it("parses a documented Organization payload", () => {
    expect(organizationSchema.parse(documentedOrganization)).toMatchObject(
      documentedOrganization,
    );
  });

  it("allows omitted optional legalNameAm, status, and kycStatus", () => {
    expect(
      organizationSchema.parse({
        id: "org_1",
        organizationType: "IMPORTER",
        legalNameEn: "Importer PLC",
        tin: "1000001006",
      }),
    ).toMatchObject({
      id: "org_1",
      organizationType: "IMPORTER",
      tin: "1000001006",
    });
  });

  it("rejects undocumented organization types on the Organization payload", () => {
    expect(
      organizationSchema.safeParse({
        ...documentedOrganization,
        organizationType: "DISTRIBUTOR",
      }).success,
    ).toBe(false);
  });
});

describe("createOrganizationInputSchema", () => {
  const validInput = {
    organizationType: "MANUFACTURER",
    legalNameEn: "Habesha Breweries S.C.",
    legalNameAm: "ሀበሻ",
    tin: "0048291042",
  };

  it("accepts the required create fields", () => {
    expect(createOrganizationInputSchema.parse(validInput)).toMatchObject(
      validInput,
    );
  });

  it.each(["organizationType", "legalNameEn", "legalNameAm", "tin"] as const)(
    "rejects create input missing %s",
    (field) => {
      const input = { ...validInput };
      delete input[field];
      expect(createOrganizationInputSchema.safeParse(input).success).toBe(false);
      expect(safeParseCreateOrganizationInput(input).success).toBe(false);
    },
  );

  it("rejects undocumented organization types on create", () => {
    expect(
      createOrganizationInputSchema.safeParse({
        ...validInput,
        organizationType: "DISTRIBUTOR",
      }).success,
    ).toBe(false);
  });
});

describe("listOrganizationsQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListOrganizationsQuery({})).toEqual({
      search: undefined,
      status: undefined,
      organizationType: undefined,
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("accepts page and limit and mirrors limit onto pageSize", () => {
    expect(
      listOrganizationsQuerySchema.parse({
        search: "  acme  ",
        status: "pending_verification",
        organizationType: "manufacturer",
        page: "2",
        limit: "50",
      }),
    ).toEqual({
      search: "acme",
      status: "PENDING_VERIFICATION",
      organizationType: "MANUFACTURER",
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it("forwards live OpenAPI organizationType and rejects stale types", () => {
    expect(
      listOrganizationsQuerySchema.parse({ organizationType: "IMPORTER" }),
    ).toMatchObject({ organizationType: "IMPORTER" });
    expect(
      safeParseListOrganizationsQuery({ organizationType: "DISTRIBUTOR" })
        .success,
    ).toBe(false);
  });

  it("accepts pageSize as the UI alias for limit", () => {
    expect(
      listOrganizationsQuerySchema.parse({
        page: 3,
        pageSize: 10,
      }),
    ).toMatchObject({
      page: 3,
      limit: 10,
      pageSize: 10,
    });
  });

  it("prefers limit when both limit and pageSize are sent", () => {
    expect(
      listOrganizationsQuerySchema.parse({
        pageSize: 10,
        limit: 50,
      }),
    ).toMatchObject({
      limit: 50,
      pageSize: 50,
    });
  });

  it.each(CONTRACT_ORGANIZATION_STATUSES)(
    "forwards documented list status %s",
    (status) => {
      expect(listOrganizationsQuerySchema.parse({ status })).toMatchObject({
        status,
        page: 1,
        limit: 20,
      });
    },
  );

  it.each(STALE_ORGANIZATION_STATUSES)(
    "rejects stale list status %s",
    (status) => {
      expect(safeParseListOrganizationsQuery({ status }).success).toBe(false);
    },
  );

  it("rejects page below 1 and limit above 100", () => {
    expect(safeParseListOrganizationsQuery({ page: 0 }).success).toBe(false);
    expect(safeParseListOrganizationsQuery({ limit: 101 }).success).toBe(false);
    expect(safeParseListOrganizationsQuery({ pageSize: 0 }).success).toBe(false);
  });
});
