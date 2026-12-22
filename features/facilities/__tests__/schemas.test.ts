import { describe, expect, it } from "vitest";
import {
  createFacilityInputSchema,
  facilityListStatusSchema,
  facilitySchema,
  facilityTypeSchema,
  listFacilitiesQuerySchema,
  parseListFacilitiesQuery,
  safeParseCreateFacilityInput,
  safeParseListFacilitiesQuery,
} from "@/features/facilities/schemas";
import {
  FACILITY_LIST_STATUSES,
  parseFacilitiesListUrlQuery,
  parseFacilityListStatus,
  parseFacilityListType,
} from "@/features/facilities/facilities-list";
import { facilityActions } from "@/features/workflows/workflow";

const CONTRACT_FACILITY_STATUSES = [
  "APPLICATION",
  "DRAFT",
  "SUBMITTED",
  "PENDING",
  "PENDING_APPROVAL",
  "ACTIVE",
  "SUSPENDED",
  "CLOSED",
] as const;

const STALE_OR_UNDOCUMENTED_FACILITY_STATUSES = [
  "PENDING_VERIFICATION",
  "UNDER_REVIEW",
  "REJECTED",
  "APPROVED",
  "INACTIVE",
  "REGISTERED",
  "VERIFIED",
] as const;

const CONTRACT_FACILITY_TYPES = [
  "MANUFACTURING",
  "WAREHOUSE",
  "IMPORT_POINT",
  "EXPORT_POINT",
  "CUSTOMS",
  "DISTRIBUTION",
  "RETAIL",
  "OFFICE",
  "OTHER",
] as const;

const documentedFacility = {
  id: "fac_1",
  organizationId: "org_1",
  nameEn: "Awash Plant",
  nameAm: "አዋሽ",
  type: "MANUFACTURING",
  status: "ACTIVE",
};

describe("facility list status contract", () => {
  it("locks GET /facilities/organization/{id} statuses from lib/facilities-list", () => {
    expect([...FACILITY_LIST_STATUSES]).toEqual([...CONTRACT_FACILITY_STATUSES]);
    expect(facilityListStatusSchema.options).toEqual([
      ...CONTRACT_FACILITY_STATUSES,
    ]);
  });

  it.each(CONTRACT_FACILITY_STATUSES)(
    "accepts documented status %s",
    (status) => {
      expect(facilityListStatusSchema.parse(status)).toBe(status);
      expect(parseFacilityListStatus(status)).toBe(status);
      expect(parseFacilityListStatus(status.toLowerCase())).toBe(status);
    },
  );

  it.each(STALE_OR_UNDOCUMENTED_FACILITY_STATUSES)(
    "rejects undocumented status %s",
    (status) => {
      expect(facilityListStatusSchema.safeParse(status).success).toBe(false);
      expect(parseFacilityListStatus(status)).toBeUndefined();
    },
  );

  it("keeps workflow pre-active statuses that facilityActions still approve", () => {
    for (const status of [
      "APPLICATION",
      "DRAFT",
      "SUBMITTED",
      "PENDING",
      "PENDING_APPROVAL",
    ] as const) {
      expect(facilityActions(status).approve).toBe(true);
      expect(CONTRACT_FACILITY_STATUSES).toContain(status);
    }
    expect(facilityActions("ACTIVE").suspend).toBe(true);
    expect(facilityActions("ACTIVE").close).toBe(true);
    expect(facilityActions("SUSPENDED").close).toBe(true);
  });
});

describe("facility type schema", () => {
  it("locks FACILITY_TYPES", () => {
    expect(facilityTypeSchema.options).toEqual([...CONTRACT_FACILITY_TYPES]);
  });

  it.each(CONTRACT_FACILITY_TYPES)("accepts documented type %s", (type) => {
    expect(facilityTypeSchema.parse(type)).toBe(type);
    expect(parseFacilityListType(type)).toBe(type);
  });

  it.each(["PLANT", "FACTORY", "STORAGE"])(
    "rejects undocumented type %s",
    (type) => {
      expect(facilityTypeSchema.safeParse(type).success).toBe(false);
      expect(parseFacilityListType(type)).toBeUndefined();
    },
  );
});

describe("facilitySchema", () => {
  it("parses a documented Facility payload", () => {
    expect(facilitySchema.parse(documentedFacility)).toMatchObject(
      documentedFacility,
    );
  });

  it("rejects undocumented facility types on the Facility payload", () => {
    expect(
      facilitySchema.safeParse({
        ...documentedFacility,
        type: "PLANT",
      }).success,
    ).toBe(false);
  });
});

describe("createFacilityInputSchema", () => {
  const validInput = {
    organizationId: "org_1",
    nameEn: "Habesha Plant",
    nameAm: "ሀበሻ",
    type: "MANUFACTURING",
    regionId: "reg_1",
    zoneId: "zone_1",
    woredaId: "wor_1",
    kebeleId: "keb_1",
  };

  it("accepts the required create fields", () => {
    expect(createFacilityInputSchema.parse(validInput)).toMatchObject(validInput);
  });

  it.each([
    "organizationId",
    "nameEn",
    "nameAm",
    "type",
    "regionId",
    "zoneId",
    "woredaId",
    "kebeleId",
  ] as const)("rejects create input missing %s", (field) => {
    const input = { ...validInput };
    delete input[field];
    expect(createFacilityInputSchema.safeParse(input).success).toBe(false);
    expect(safeParseCreateFacilityInput(input).success).toBe(false);
  });
});

describe("listFacilitiesQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListFacilitiesQuery({})).toEqual({
      organizationId: undefined,
      status: undefined,
      type: undefined,
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("accepts page and limit and mirrors limit onto pageSize", () => {
    expect(
      listFacilitiesQuerySchema.parse({
        organizationId: "org_1",
        status: "pending_approval",
        type: "warehouse",
        page: "2",
        limit: "50",
      }),
    ).toEqual({
      organizationId: "org_1",
      status: "PENDING_APPROVAL",
      type: "WAREHOUSE",
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it.each(CONTRACT_FACILITY_STATUSES)(
    "forwards documented list status %s",
    (status) => {
      expect(listFacilitiesQuerySchema.parse({ status })).toMatchObject({
        status,
        page: 1,
        limit: 20,
      });
    },
  );

  it.each(STALE_OR_UNDOCUMENTED_FACILITY_STATUSES)(
    "rejects stale list status %s",
    (status) => {
      expect(safeParseListFacilitiesQuery({ status }).success).toBe(false);
    },
  );

  it("rejects page below 1 and limit above 100", () => {
    expect(safeParseListFacilitiesQuery({ page: 0 }).success).toBe(false);
    expect(safeParseListFacilitiesQuery({ limit: 101 }).success).toBe(false);
    expect(safeParseListFacilitiesQuery({ pageSize: 0 }).success).toBe(false);
  });
});

describe("parseFacilitiesListUrlQuery", () => {
  it("reads org scope, documented filters, and pagination from the URL", () => {
    expect(
      parseFacilitiesListUrlQuery({
        organizationId: "  org_1  ",
        status: "active",
        type: "warehouse",
        page: "2",
        pageSize: "50",
      }),
    ).toEqual({
      organizationId: "org_1",
      status: "ACTIVE",
      type: "WAREHOUSE",
      page: 2,
      pageSize: 50,
    });
  });

  it.each(["PENDING_VERIFICATION", "UNDER_REVIEW"])(
    "drops undocumented URL status %s so the gateway is not called with it",
    (status) => {
      expect(parseFacilitiesListUrlQuery({ status }).status).toBeUndefined();
    },
  );
});
