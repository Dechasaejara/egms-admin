import { describe, expect, it } from "vitest";
import {
  ISSUED_LICENSE_STATUSES,
  LICENSE_APPLICATION_STATUSES,
  LICENSE_DOCUMENT_TYPES,
  LICENSE_TYPE_CODES,
  attachLicenseApplicationDocumentsInputSchema,
  createLicenseApplicationInputSchema,
  issuedLicenseSchema,
  issuedLicenseStatusSchema,
  licenseApplicationSchema,
  licenseApplicationStatusSchema,
  licenseDocumentTypeSchema,
  licenseTypeCodeSchema,
  listIssuedLicensesQuerySchema,
  listLicenseApplicationsQuerySchema,
  listLicensesQuerySchema,
  parseListIssuedLicensesQuery,
  parseListLicenseApplicationsQuery,
  parseListLicensesQuery,
  safeParseAttachLicenseApplicationDocumentsInput,
  safeParseCreateLicenseApplicationInput,
  safeParseListIssuedLicensesQuery,
  safeParseListLicenseApplicationsQuery,
  safeParseListLicensesQuery,
} from "@/features/licenses/schemas";
import {
  parseIssuedLicenseListStatus,
  parseLicenseApplicationListStatus,
  parseLicensesListUrlQuery,
  parseLicensesListView,
} from "@/features/licenses/licenses-list-query";

const CONTRACT_LICENSE_APPLICATION_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "PAYMENT_VERIFIED",
  "APPROVED",
  "REJECTED",
  "WITHDRAWN",
] as const;

const UNDOCUMENTED_LICENSE_APPLICATION_STATUSES = [
  "APPLICATION",
  "PENDING",
  "PENDING_APPROVAL",
  "ACTIVE",
  "ISSUED",
  "SUSPENDED",
  "EXPIRED",
  "INACTIVE",
] as const;

const CONTRACT_ISSUED_LICENSE_STATUSES = [
  "ISSUED",
  "ACTIVE",
  "SUSPENDED",
  "REVOKED",
  "EXPIRED",
] as const;

const UNDOCUMENTED_ISSUED_LICENSE_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "WITHDRAWN",
  "INACTIVE",
] as const;

const CONTRACT_LICENSE_TYPE_CODES = [
  "MANUFACTURING",
  "IMPORT",
  "EXPORT",
  "DISTRIBUTION",
  "WHOLESALE",
  "RETAIL",
  "WAREHOUSE",
  "SPECIAL",
  "OTHER",
] as const;

const CONTRACT_LICENSE_DOCUMENT_TYPES = [
  "TRADE_LICENSE",
  "TIN_CERTIFICATE",
  "FACILITY_PERMIT",
  "PRODUCT_REGISTRATION",
  "OTHER",
] as const;

const documentedApplication = {
  id: "app_1",
  organizationId: "org_1",
  licenseType: "MANUFACTURING",
  status: "DRAFT",
  facilityIds: ["fac_1"],
  productIds: ["prd_1"],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
};

const documentedIssued = {
  id: "lic_1",
  organizationId: "org_1",
  applicationId: "app_1",
  licenseType: "MANUFACTURING",
  licenseNumber: "LIC-001",
  status: "ACTIVE",
  issuedAt: "2026-01-03T00:00:00.000Z",
  expiresAt: "2027-01-03T00:00:00.000Z",
};

describe("license application status schema", () => {
  it("locks application statuses from workflow and live license UI", () => {
    expect([...LICENSE_APPLICATION_STATUSES]).toEqual([
      ...CONTRACT_LICENSE_APPLICATION_STATUSES,
    ]);
    expect(licenseApplicationStatusSchema.options).toEqual([
      ...CONTRACT_LICENSE_APPLICATION_STATUSES,
    ]);
  });

  it.each(CONTRACT_LICENSE_APPLICATION_STATUSES)(
    "accepts documented application status %s",
    (status) => {
      expect(licenseApplicationStatusSchema.parse(status)).toBe(status);
      expect(parseLicenseApplicationListStatus(status)).toBe(status);
      expect(parseLicenseApplicationListStatus(status.toLowerCase())).toBe(status);
    },
  );

  it.each(UNDOCUMENTED_LICENSE_APPLICATION_STATUSES)(
    "rejects undocumented application status %s",
    (status) => {
      expect(licenseApplicationStatusSchema.safeParse(status).success).toBe(false);
      expect(parseLicenseApplicationListStatus(status)).toBeUndefined();
    },
  );
});

describe("issued license status schema", () => {
  it("locks issued-license statuses from workflow and live license UI", () => {
    expect([...ISSUED_LICENSE_STATUSES]).toEqual([
      ...CONTRACT_ISSUED_LICENSE_STATUSES,
    ]);
    expect(issuedLicenseStatusSchema.options).toEqual([
      ...CONTRACT_ISSUED_LICENSE_STATUSES,
    ]);
  });

  it.each(CONTRACT_ISSUED_LICENSE_STATUSES)(
    "accepts documented issued status %s",
    (status) => {
      expect(issuedLicenseStatusSchema.parse(status)).toBe(status);
      expect(parseIssuedLicenseListStatus(status)).toBe(status);
    },
  );

  it.each(UNDOCUMENTED_ISSUED_LICENSE_STATUSES)(
    "rejects undocumented issued status %s",
    (status) => {
      expect(issuedLicenseStatusSchema.safeParse(status).success).toBe(false);
      expect(parseIssuedLicenseListStatus(status)).toBeUndefined();
    },
  );
});

describe("license type and document enums", () => {
  it("locks LICENSE_TYPE_CODES from lib/api/types", () => {
    expect([...LICENSE_TYPE_CODES]).toEqual([...CONTRACT_LICENSE_TYPE_CODES]);
    expect(licenseTypeCodeSchema.options).toEqual([...CONTRACT_LICENSE_TYPE_CODES]);
  });

  it.each(CONTRACT_LICENSE_TYPE_CODES)("accepts documented license type %s", (code) => {
    expect(licenseTypeCodeSchema.parse(code)).toBe(code);
  });

  it.each(["IMPORT_EXPORT", "RETAIL_SHOP", "FACTORY"])(
    "rejects undocumented license type %s",
    (code) => {
      expect(licenseTypeCodeSchema.safeParse(code).success).toBe(false);
    },
  );

  it("locks document types used by the application documents panel", () => {
    expect([...LICENSE_DOCUMENT_TYPES]).toEqual([...CONTRACT_LICENSE_DOCUMENT_TYPES]);
  });

  it.each(CONTRACT_LICENSE_DOCUMENT_TYPES)(
    "accepts documented document type %s",
    (documentType) => {
      expect(licenseDocumentTypeSchema.parse(documentType)).toBe(documentType);
    },
  );

  it.each(["PASSPORT", "NATIONAL_ID", "PHOTO"])(
    "rejects undocumented document type %s",
    (documentType) => {
      expect(licenseDocumentTypeSchema.safeParse(documentType).success).toBe(false);
    },
  );
});

describe("licenseApplicationSchema", () => {
  it("parses a documented GET /license-applications/{id} payload", () => {
    expect(licenseApplicationSchema.parse(documentedApplication)).toMatchObject(
      documentedApplication,
    );
  });

  it("rejects an application payload missing id or organizationId", () => {
    expect(
      licenseApplicationSchema.safeParse({ organizationId: "org_1" }).success,
    ).toBe(false);
    expect(licenseApplicationSchema.safeParse({ id: "app_1" }).success).toBe(false);
  });
});

describe("issuedLicenseSchema", () => {
  it("parses a documented GET /licenses/{id} payload", () => {
    expect(issuedLicenseSchema.parse(documentedIssued)).toMatchObject(documentedIssued);
  });

  it("rejects an issued license payload missing id or organizationId", () => {
    expect(issuedLicenseSchema.safeParse({ organizationId: "org_1" }).success).toBe(
      false,
    );
    expect(issuedLicenseSchema.safeParse({ id: "lic_1" }).success).toBe(false);
  });
});

describe("createLicenseApplicationInputSchema", () => {
  const validInput = {
    organizationId: "org_1",
    licenseType: "MANUFACTURING" as const,
    facilityIds: ["fac_1"],
    productIds: ["prd_1"],
  };

  it("accepts documented POST /license-applications fields", () => {
    expect(createLicenseApplicationInputSchema.parse(validInput)).toMatchObject(
      validInput,
    );
  });

  it.each(["organizationId", "licenseType"] as const)(
    "rejects create input missing %s",
    (field) => {
      const input = { ...validInput };
      delete input[field];
      expect(createLicenseApplicationInputSchema.safeParse(input).success).toBe(false);
      expect(safeParseCreateLicenseApplicationInput(input).success).toBe(false);
    },
  );

  it("rejects undocumented create licenseType", () => {
    expect(
      safeParseCreateLicenseApplicationInput({
        ...validInput,
        licenseType: "FACTORY",
      }).success,
    ).toBe(false);
  });
});

describe("attachLicenseApplicationDocumentsInputSchema", () => {
  it("accepts documented attach payload", () => {
    expect(
      attachLicenseApplicationDocumentsInputSchema.parse({
        documents: [{ objectId: "obj_1", documentType: "TRADE_LICENSE" }],
      }),
    ).toMatchObject({
      documents: [{ objectId: "obj_1", documentType: "TRADE_LICENSE" }],
    });
  });

  it("rejects undocumented documentType", () => {
    expect(
      safeParseAttachLicenseApplicationDocumentsInput({
        documents: [{ objectId: "obj_1", documentType: "PASSPORT" }],
      }).success,
    ).toBe(false);
  });
});

describe("list query schemas send page + limit", () => {
  it("defaults application list page and limit", () => {
    expect(parseListLicenseApplicationsQuery({})).toEqual({
      organizationId: undefined,
      status: undefined,
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("maps pageSize onto limit for GET /organizations/{id}/license-applications", () => {
    expect(
      listLicenseApplicationsQuerySchema.parse({
        organizationId: "org_1",
        status: "submitted",
        page: "2",
        pageSize: "50",
      }),
    ).toEqual({
      organizationId: "org_1",
      status: "SUBMITTED",
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it("defaults issued list page and limit", () => {
    expect(parseListIssuedLicensesQuery({})).toEqual({
      organizationId: undefined,
      status: undefined,
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("maps pageSize onto limit for GET /organizations/{id}/licenses", () => {
    expect(
      listIssuedLicensesQuerySchema.parse({
        status: "active",
        page: 3,
        limit: 10,
      }),
    ).toEqual({
      organizationId: undefined,
      status: "ACTIVE",
      page: 3,
      limit: 10,
      pageSize: 10,
    });
  });

  it.each(UNDOCUMENTED_LICENSE_APPLICATION_STATUSES)(
    "rejects undocumented application list status %s",
    (status) => {
      expect(safeParseListLicenseApplicationsQuery({ status }).success).toBe(false);
    },
  );

  it.each(UNDOCUMENTED_ISSUED_LICENSE_STATUSES)(
    "rejects undocumented issued list status %s",
    (status) => {
      expect(safeParseListIssuedLicensesQuery({ status }).success).toBe(false);
    },
  );

  it("rejects limit above 100", () => {
    expect(safeParseListLicenseApplicationsQuery({ limit: 101 }).success).toBe(false);
    expect(safeParseListIssuedLicensesQuery({ pageSize: 250 }).success).toBe(false);
  });
});

describe("licenses list URL query", () => {
  it("defaults view to applications and page/limit to 1/20", () => {
    expect(parseLicensesListUrlQuery({})).toEqual({
      organizationId: undefined,
      view: "applications",
      status: undefined,
      page: 1,
      pageSize: 20,
    });
    expect(parseLicensesListView("issued")).toBe("issued");
    expect(parseListLicensesQuery({ view: "issued", status: "ACTIVE" })).toMatchObject({
      view: "issued",
      status: "ACTIVE",
      page: 1,
      limit: 20,
    });
  });

  it("drops undocumented URL status instead of sending it", () => {
    expect(parseLicensesListUrlQuery({ status: "PENDING" }).status).toBeUndefined();
    expect(
      parseLicensesListUrlQuery({ view: "issued", status: "DRAFT" }).status,
    ).toBeUndefined();
  });

  it("rejects undocumented combined list status for the active view", () => {
    expect(
      safeParseListLicensesQuery({ view: "applications", status: "ACTIVE" }).success,
    ).toBe(false);
    expect(
      listLicensesQuerySchema.safeParse({ view: "issued", status: "DRAFT" }).success,
    ).toBe(false);
  });
});
