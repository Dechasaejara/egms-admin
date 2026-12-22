import { describe, expect, it } from "vitest";
import {
  UID_COMPONENT_TYPES,
  UID_POLICY_STATUSES,
  createUidPolicyInputSchema,
  listUidPoliciesQuerySchema,
  parseListUidPoliciesQuery,
  previewUidPolicyInputSchema,
  safeParseCreateUidPolicyInput,
  safeParseListUidPoliciesQuery,
  safeParsePreviewUidPolicyInput,
  uidComponentTypeSchema,
  uidPolicySchema,
  uidPolicyStatusSchema,
} from "@/features/uid-policies/schemas";
import {
  parseUidPoliciesListUrlQuery,
  parseUidPolicyListStatus,
} from "@/features/uid-policies/schemas";

const CONTRACT_UID_POLICY_STATUSES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "ACTIVE",
  "RETIRED",
] as const;

const UNDOCUMENTED_UID_POLICY_STATUSES = [
  "APPROVED",
  "PENDING",
  "SUBMITTED",
  "INACTIVE",
  "ARCHIVED",
  "APPLICATION",
  "CLOSED",
] as const;

const CONTRACT_UID_COMPONENT_TYPES = [
  "FIXED_TEXT",
  "ORGANIZATION_CODE",
  "PRODUCT_CODE",
  "MARKING_TYPE_CODE",
  "FACILITY_CODE",
  "DATE",
  "SEQUENCE",
  "CHECK_DIGIT",
] as const;

const UNDOCUMENTED_UID_COMPONENT_TYPES = [
  "LITERAL",
  "ORG",
  "PRODUCT",
  "SERIAL",
  "RANDOM",
  "UUID",
] as const;

const documentedPolicy = {
  id: "pol_1",
  code: "DEFAULT",
  nameEn: "Default UID policy",
  nameAm: "ነባሪ የዩአይዲ ደንብ",
  status: "DRAFT",
  template: "{ORG}{PRODUCT}{SEQ}",
  priority: 100,
  components: [
    { position: 0, type: "ORGANIZATION_CODE" },
    { position: 1, type: "PRODUCT_CODE" },
    { position: 2, type: "SEQUENCE", sequenceKey: "default", width: 8 },
  ],
};

const documentedCreate = {
  code: "DEFAULT",
  nameEn: "Default UID policy",
  nameAm: "ነባሪ የዩአይዲ ደንብ",
  template: "{ORG}{PRODUCT}{SEQ}",
  components: [
    { position: 0, type: "ORGANIZATION_CODE" },
    { position: 1, type: "PRODUCT_CODE" },
    { position: 2, type: "SEQUENCE", sequenceKey: "default", width: 8 },
  ],
};

describe("UID policy status schema", () => {
  it("locks documented GET /admin/uid-policies status values", () => { // pragma: allowlist secret
    expect([...UID_POLICY_STATUSES]).toEqual([...CONTRACT_UID_POLICY_STATUSES]);
    expect(uidPolicyStatusSchema.options).toEqual([
      ...CONTRACT_UID_POLICY_STATUSES,
    ]);
  });

  it.each(CONTRACT_UID_POLICY_STATUSES)(
    "accepts documented status %s",
    (status) => {
      expect(uidPolicyStatusSchema.parse(status)).toBe(status);
      expect(parseUidPolicyListStatus(status)).toBe(status);
      expect(parseUidPolicyListStatus(status.toLowerCase())).toBe(status);
    },
  );

  it.each(UNDOCUMENTED_UID_POLICY_STATUSES)(
    "rejects undocumented status %s",
    (status) => {
      expect(uidPolicyStatusSchema.safeParse(status).success).toBe(false);
      expect(parseUidPolicyListStatus(status)).toBeUndefined();
    },
  );
});

describe("UID component type schema", () => {
  it("locks documented UID component types", () => {
    expect([...UID_COMPONENT_TYPES]).toEqual([...CONTRACT_UID_COMPONENT_TYPES]);
    expect(uidComponentTypeSchema.options).toEqual([
      ...CONTRACT_UID_COMPONENT_TYPES,
    ]);
  });

  it.each(CONTRACT_UID_COMPONENT_TYPES)("accepts documented type %s", (type) => {
    expect(uidComponentTypeSchema.parse(type)).toBe(type);
  });

  it.each(UNDOCUMENTED_UID_COMPONENT_TYPES)(
    "rejects undocumented type %s",
    (type) => {
      expect(uidComponentTypeSchema.safeParse(type).success).toBe(false);
    },
  );
});

describe("uidPolicySchema", () => {
  it("parses a documented UID policy payload", () => {
    expect(uidPolicySchema.parse(documentedPolicy)).toMatchObject(
      documentedPolicy,
    );
  });

  it("allows omitted optional template, names, and status", () => {
    expect(
      uidPolicySchema.parse({
        id: "pol_2",
        code: "ORG1",
        nameEn: "Org policy",
      }),
    ).toMatchObject({
      id: "pol_2",
      code: "ORG1",
      nameEn: "Org policy",
    });
  });

  it("rejects a policy payload missing required identity fields", () => {
    expect(
      uidPolicySchema.safeParse({
        code: "DEFAULT",
        nameEn: "Default UID policy",
      }).success,
    ).toBe(false);
  });
});

describe("createUidPolicyInputSchema", () => {
  it("accepts the required create fields", () => {
    expect(createUidPolicyInputSchema.parse(documentedCreate)).toMatchObject(
      documentedCreate,
    );
  });

  it.each(["code", "nameEn", "nameAm", "template", "components"] as const)(
    "rejects create input missing %s",
    (field) => {
      const input = { ...documentedCreate };
      delete input[field];
      expect(createUidPolicyInputSchema.safeParse(input).success).toBe(false);
      expect(safeParseCreateUidPolicyInput(input).success).toBe(false);
    },
  );

  it("rejects create input with an empty components list", () => {
    expect(
      createUidPolicyInputSchema.safeParse({
        ...documentedCreate,
        components: [],
      }).success,
    ).toBe(false);
  });
});

describe("previewUidPolicyInputSchema", () => {
  const validPreview = {
    organizationCode: "ORG",
    productCode: "PRD",
    facilityCode: "FAC",
    markingTypeCode: "DOM",
    count: 3,
  };

  it("accepts documented preview fields", () => {
    expect(previewUidPolicyInputSchema.parse(validPreview)).toMatchObject(
      validPreview,
    );
  });

  it.each([
    "organizationCode",
    "productCode",
    "facilityCode",
    "markingTypeCode",
  ] as const)("rejects preview input missing %s", (field) => {
    const input = { ...validPreview };
    delete input[field];
    expect(previewUidPolicyInputSchema.safeParse(input).success).toBe(false);
    expect(safeParsePreviewUidPolicyInput(input).success).toBe(false);
  });
});

describe("listUidPoliciesQuerySchema", () => {
  it("defaults page and limit for GET /admin/uid-policies", () => { // pragma: allowlist secret
    expect(parseListUidPoliciesQuery({})).toEqual({
      status: undefined,
      organizationId: undefined,
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("maps pageSize onto the gateway limit alias", () => {
    expect(
      listUidPoliciesQuerySchema.parse({
        page: "2",
        pageSize: "50",
        status: "active",
        organizationId: "org_1",
      }),
    ).toEqual({
      status: "ACTIVE",
      organizationId: "org_1",
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it("prefers limit over pageSize when both are sent", () => {
    expect(
      parseListUidPoliciesQuery({ page: 1, pageSize: 10, limit: 20 }),
    ).toMatchObject({ limit: 20, pageSize: 20 });
  });

  it("rejects undocumented list status values", () => {
    expect(
      safeParseListUidPoliciesQuery({ status: "APPROVED" }).success,
    ).toBe(false);
  });

  it("rejects a limit above 100", () => {
    expect(safeParseListUidPoliciesQuery({ limit: 101 }).success).toBe(false);
  });
});

describe("parseUidPoliciesListUrlQuery", () => {
  it("drops undocumented status filters from the list URL", () => {
    expect(
      parseUidPoliciesListUrlQuery({
        status: "APPROVED",
        page: "3",
        pageSize: "20",
      }),
    ).toMatchObject({
      status: undefined,
      page: 3,
      pageSize: 20,
    });
  });
});
