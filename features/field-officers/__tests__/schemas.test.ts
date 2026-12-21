import { describe, expect, it } from "vitest";
import {
  createFieldOfficerInputSchema,
  fieldOfficerListStatusSchema,
  fieldOfficerSchema,
  listFieldOfficersQuerySchema,
  parseListFieldOfficersQuery,
  patchFieldOfficerStatusInputSchema,
  safeParseCreateFieldOfficerInput,
  safeParseListFieldOfficersQuery,
  safeParsePatchFieldOfficerStatusInput,
} from "@/features/field-officers/schemas";

const CONTRACT_FIELD_OFFICER_LIST_STATUSES = [
  "ACTIVE",
  "ON_LEAVE",
  "SUSPENDED",
  "DEACTIVATED",
] as const;

const UNDOCUMENTED_FIELD_OFFICER_LIST_STATUSES = [
  "LOCKED",
  "INACTIVE",
  "INVITED",
  "PENDING",
  "DRAFT",
  "APPLICATION",
  "CLOSED",
  "DELETED",
  "PENDING_VERIFICATION",
] as const;

const documentedFieldOfficer = {
  id: "fo_1",
  username: "officer.abebe",
  email: "abebe@example.gov.et",
  firstName: "Abebe",
  lastName: "Kebede",
  userType: "FIELD_OFFICER",
  status: "ACTIVE",
};

describe("field officer list status schema", () => {
  it("locks documented GET /field-officers status values", () => {
    expect(fieldOfficerListStatusSchema.options).toEqual([
      ...CONTRACT_FIELD_OFFICER_LIST_STATUSES,
    ]);
  });

  it.each(CONTRACT_FIELD_OFFICER_LIST_STATUSES)(
    "accepts documented status %s",
    (status) => {
      expect(fieldOfficerListStatusSchema.parse(status)).toBe(status);
    },
  );

  it.each(UNDOCUMENTED_FIELD_OFFICER_LIST_STATUSES)(
    "rejects undocumented status %s",
    (status) => {
      expect(fieldOfficerListStatusSchema.safeParse(status).success).toBe(false);
    },
  );
});

describe("fieldOfficerSchema", () => {
  it("parses a documented field officer payload", () => {
    expect(fieldOfficerSchema.parse(documentedFieldOfficer)).toMatchObject(
      documentedFieldOfficer,
    );
  });

  it("allows omitted optional names, phone, and status", () => {
    expect(
      fieldOfficerSchema.parse({
        id: "fo_2",
        username: "officer.sara",
        email: "sara@example.gov.et",
        userType: "FIELD_OFFICER",
      }),
    ).toMatchObject({
      id: "fo_2",
      username: "officer.sara",
      userType: "FIELD_OFFICER",
    });
  });

  it("allows LOCKED on a field officer record without treating it as a list filter", () => {
    expect(
      fieldOfficerSchema.parse({
        ...documentedFieldOfficer,
        status: "LOCKED",
      }),
    ).toMatchObject({
      status: "LOCKED",
    });
    expect(fieldOfficerListStatusSchema.safeParse("LOCKED").success).toBe(false);
  });

  it("rejects a field officer payload missing required identity fields", () => {
    expect(
      fieldOfficerSchema.safeParse({
        username: "officer.abebe",
        email: "abebe@example.gov.et",
        userType: "FIELD_OFFICER",
      }).success,
    ).toBe(false);
  });
});

describe("createFieldOfficerInputSchema", () => {
  const validInput = {
    username: "officer.abebe",
    email: "abebe@example.gov.et",
    firstName: "Abebe",
    lastName: "Kebede",
  };

  it("accepts the required create fields", () => {
    expect(createFieldOfficerInputSchema.parse(validInput)).toMatchObject(
      validInput,
    );
  });

  it.each(["username", "email", "firstName", "lastName"] as const)(
    "rejects create input missing %s",
    (field) => {
      const input = { ...validInput };
      delete input[field];
      expect(createFieldOfficerInputSchema.safeParse(input).success).toBe(false);
      expect(safeParseCreateFieldOfficerInput(input).success).toBe(false);
    },
  );
});

describe("patchFieldOfficerStatusInputSchema", () => {
  it.each(CONTRACT_FIELD_OFFICER_LIST_STATUSES)(
    "accepts documented operational status %s",
    (status) => {
      expect(patchFieldOfficerStatusInputSchema.parse({ status })).toMatchObject({
        status,
      });
    },
  );

  it.each(UNDOCUMENTED_FIELD_OFFICER_LIST_STATUSES)(
    "rejects undocumented patch status %s",
    (status) => {
      expect(
        safeParsePatchFieldOfficerStatusInput({ status }).success,
      ).toBe(false);
    },
  );
});

describe("listFieldOfficersQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListFieldOfficersQuery({})).toEqual({
      status: undefined,
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("accepts page and limit and mirrors limit onto pageSize", () => {
    expect(
      listFieldOfficersQuerySchema.parse({
        status: "on_leave",
        page: "2",
        limit: "50",
      }),
    ).toEqual({
      status: "ON_LEAVE",
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it("accepts pageSize as the UI alias for limit", () => {
    expect(
      listFieldOfficersQuerySchema.parse({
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
      listFieldOfficersQuerySchema.parse({
        pageSize: 10,
        limit: 50,
      }),
    ).toMatchObject({
      limit: 50,
      pageSize: 50,
    });
  });

  it.each(CONTRACT_FIELD_OFFICER_LIST_STATUSES)(
    "forwards documented list status %s",
    (status) => {
      expect(listFieldOfficersQuerySchema.parse({ status })).toMatchObject({
        status,
        page: 1,
        limit: 20,
      });
    },
  );

  it.each(UNDOCUMENTED_FIELD_OFFICER_LIST_STATUSES)(
    "rejects undocumented list status %s",
    (status) => {
      expect(safeParseListFieldOfficersQuery({ status }).success).toBe(false);
    },
  );

  it("rejects page below 1 and limit above 100", () => {
    expect(safeParseListFieldOfficersQuery({ page: 0 }).success).toBe(false);
    expect(safeParseListFieldOfficersQuery({ limit: 101 }).success).toBe(false);
    expect(safeParseListFieldOfficersQuery({ pageSize: 0 }).success).toBe(false);
  });
});
