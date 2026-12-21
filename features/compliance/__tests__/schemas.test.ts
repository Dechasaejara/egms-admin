import { describe, expect, it } from "vitest";
import {
  parseComplianceAlertsListUrlQuery,
  parseComplianceCasesListUrlQuery,
  parseSuspiciousReportsListUrlQuery,
} from "@/features/compliance/list-query";
import {
  assignComplianceCaseInputSchema,
  closeComplianceCaseInputSchema,
  complianceAlertSchema,
  complianceAlertStatusSchema,
  complianceCaseSchema,
  complianceCaseStatusSchema,
  listComplianceAlertsQuerySchema,
  listComplianceCasesQuerySchema,
  listOfficerComplianceCasesQuerySchema,
  listSuspiciousReportsQuerySchema,
  parseListComplianceAlertsQuery,
  parseListComplianceCasesQuery,
  parseListSuspiciousReportsQuery,
  resolveComplianceCaseInputSchema,
  safeParseAssignComplianceCaseInput,
  safeParseListComplianceAlertsQuery,
  safeParseListComplianceCasesQuery,
  safeParseListOfficerComplianceCasesQuery,
  safeParseListSuspiciousReportsQuery,
  safeParseResolveComplianceCaseInput,
  safeParseUpdateSuspiciousReportInput,
  suspiciousReportListStatusSchema,
  suspiciousReportSchema,
  suspiciousReportUpdateStatusSchema,
  updateSuspiciousReportInputSchema,
} from "@/features/compliance/schemas";
import {
  complianceAlertActions,
  complianceCaseActions,
} from "@/lib/workflow";

const CONTRACT_ALERT_STATUSES = [
  "OPEN",
  "ACKNOWLEDGED",
  "UNDER_REVIEW",
  "ESCALATED",
] as const;

const UNDOCUMENTED_ALERT_STATUSES = [
  "CLOSED",
  "RESOLVED",
  "ASSIGNED",
  "RECEIVED",
  "DRAFT",
  "PENDING",
] as const;

const CONTRACT_CASE_STATUSES = [
  "ASSIGNED",
  "INVESTIGATION",
  "INSPECTION_REQUIRED",
  "ENFORCEMENT",
  "RESOLVED",
  "CLOSED",
] as const;

const UNDOCUMENTED_CASE_STATUSES = [
  "OPEN",
  "ACKNOWLEDGED",
  "UNDER_REVIEW",
  "ESCALATED",
  "RECEIVED",
  "DRAFT",
] as const;

const CONTRACT_REPORT_LIST_STATUSES = [
  "RECEIVED",
  "TRIAGED",
  "LINKED_TO_CASE",
  "RESOLVED",
  "DISMISSED",
] as const;

const CONTRACT_REPORT_UPDATE_STATUSES = [
  "RECEIVED",
  "TRIAGED",
  "LINKED_TO_CASE",
  "RESOLVED",
  "DISMISSED",
] as const;

const UNDOCUMENTED_REPORT_STATUSES = [
  "OPEN",
  "PENDING",
  "DRAFT",
  "CLOSED",
  "ACKNOWLEDGED",
] as const;

describe("compliance alert status schema", () => {
  it("locks live alert list statuses used by GET /compliance/alerts", () => {
    expect(complianceAlertStatusSchema.options).toEqual([
      ...CONTRACT_ALERT_STATUSES,
    ]);
  });

  it.each(CONTRACT_ALERT_STATUSES)("accepts documented status %s", (status) => {
    expect(complianceAlertStatusSchema.parse(status)).toBe(status);
  });

  it.each(UNDOCUMENTED_ALERT_STATUSES)(
    "rejects undocumented status %s",
    (status) => {
      expect(complianceAlertStatusSchema.safeParse(status).success).toBe(false);
    },
  );
});

describe("compliance case status schema", () => {
  it("locks live case list statuses used by GET /compliance/cases", () => {
    expect(complianceCaseStatusSchema.options).toEqual([
      ...CONTRACT_CASE_STATUSES,
    ]);
  });

  it.each(CONTRACT_CASE_STATUSES)("accepts documented status %s", (status) => {
    expect(complianceCaseStatusSchema.parse(status)).toBe(status);
  });

  it.each(UNDOCUMENTED_CASE_STATUSES)(
    "rejects undocumented status %s",
    (status) => {
      expect(complianceCaseStatusSchema.safeParse(status).success).toBe(false);
    },
  );
});

describe("suspicious report status schemas", () => {
  it("locks list statuses including the live RECEIVED default", () => {
    expect(suspiciousReportListStatusSchema.options).toEqual([
      ...CONTRACT_REPORT_LIST_STATUSES,
    ]);
  });

  it("locks PATCH /compliance/suspicious-reports/:id statuses from UpdateSuspiciousReportDto", () => {
    expect(suspiciousReportUpdateStatusSchema.options).toEqual([
      ...CONTRACT_REPORT_UPDATE_STATUSES,
    ]);
  });

  it.each(CONTRACT_REPORT_UPDATE_STATUSES)(
    "accepts documented update status %s",
    (status) => {
      expect(updateSuspiciousReportInputSchema.parse({ status })).toEqual({
        status,
      });
    },
  );

  it("accepts RECEIVED as an update status (UpdateSuspiciousReportDto enum)", () => {
    expect(
      safeParseUpdateSuspiciousReportInput({ status: "RECEIVED" }).success,
    ).toBe(true);
  });

  it.each(UNDOCUMENTED_REPORT_STATUSES)(
    "rejects undocumented report status %s",
    (status) => {
      expect(suspiciousReportListStatusSchema.safeParse(status).success).toBe(
        false,
      );
      expect(
        safeParseUpdateSuspiciousReportInput({ status }).success,
      ).toBe(false);
    },
  );
});

describe("compliance record schemas", () => {
  it("parses a live alert payload", () => {
    expect(
      complianceAlertSchema.parse({
        id: "alert_1",
        status: "OPEN",
        severity: "HIGH",
        title: "Scan spike",
      }),
    ).toMatchObject({ id: "alert_1", status: "OPEN" });
  });

  it("rejects an alert payload missing id", () => {
    expect(complianceAlertSchema.safeParse({ status: "OPEN" }).success).toBe(
      false,
    );
  });

  it("parses a live case payload", () => {
    expect(
      complianceCaseSchema.parse({
        id: "case_1",
        status: "INVESTIGATION",
        assignedOfficerUserId: "user_1",
      }),
    ).toMatchObject({ id: "case_1" });
  });

  it("parses a live suspicious report payload", () => {
    expect(
      suspiciousReportSchema.parse({
        id: "rep_1",
        publicReference: "SR-1",
        status: "RECEIVED",
      }),
    ).toMatchObject({ id: "rep_1" });
  });
});

describe("compliance mutation input schemas", () => {
  it("accepts assign officerUserId", () => {
    expect(
      assignComplianceCaseInputSchema.parse({ officerUserId: "user_1" }),
    ).toEqual({ officerUserId: "user_1" });
  });

  it("rejects assign without officerUserId", () => {
    expect(safeParseAssignComplianceCaseInput({}).success).toBe(false);
  });

  it("accepts resolve resolution", () => {
    expect(
      resolveComplianceCaseInputSchema.parse({ resolution: "Closed after visit" }),
    ).toEqual({ resolution: "Closed after visit" });
  });

  it("rejects resolve without resolution", () => {
    expect(safeParseResolveComplianceCaseInput({}).success).toBe(false);
  });

  it("accepts optional close reason", () => {
    expect(closeComplianceCaseInputSchema.parse({})).toEqual({});
    expect(closeComplianceCaseInputSchema.parse({ reason: "done" })).toEqual({
      reason: "done",
    });
  });
});

describe("listComplianceAlertsQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListComplianceAlertsQuery({})).toEqual({
      status: undefined,
      severity: undefined,
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("accepts page and limit and mirrors limit onto pageSize", () => {
    expect(
      listComplianceAlertsQuerySchema.parse({
        status: "open",
        severity: "high",
        page: "2",
        limit: "50",
      }),
    ).toMatchObject({
      status: "OPEN",
      severity: "HIGH",
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it("rejects unsupported organizationId on alerts (not in live OpenAPI)", () => {
    expect(
      safeParseListComplianceAlertsQuery({ organizationId: "org_1" }).success,
    ).toBe(false);
  });

  it.each(CONTRACT_ALERT_STATUSES)(
    "forwards documented list status %s",
    (status) => {
      expect(listComplianceAlertsQuerySchema.parse({ status })).toMatchObject({
        status,
        page: 1,
        limit: 20,
      });
    },
  );

  it.each(UNDOCUMENTED_ALERT_STATUSES)(
    "rejects undocumented list status %s",
    (status) => {
      expect(safeParseListComplianceAlertsQuery({ status }).success).toBe(false);
    },
  );

  it("rejects page below 1 and limit above 100", () => {
    expect(safeParseListComplianceAlertsQuery({ page: 0 }).success).toBe(false);
    expect(safeParseListComplianceAlertsQuery({ limit: 101 }).success).toBe(
      false,
    );
  });
});

describe("listComplianceAlertsQuerySchema severity", () => {
  it.each(["LOW", "MEDIUM", "HIGH", "CRITICAL"])(
    "forwards OpenAPI severity %s",
    (severity) => {
      expect(
        listComplianceAlertsQuerySchema.parse({ severity: severity.toLowerCase() }),
      ).toMatchObject({ severity });
    },
  );

  it("rejects undocumented severity and organizationId-less contract", () => {
    expect(
      safeParseListComplianceAlertsQuery({ severity: "URGENT" }).success,
    ).toBe(false);
    expect(
      listComplianceAlertsQuerySchema.parse({ organizationId: "org_1" }),
    ).not.toHaveProperty("organizationId");
  });
});

describe("listComplianceCasesQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListComplianceCasesQuery({})).toMatchObject({
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it.each(CONTRACT_CASE_STATUSES)(
    "forwards documented list status %s",
    (status) => {
      expect(listComplianceCasesQuerySchema.parse({ status })).toMatchObject({
        status,
      });
    },
  );

  it.each(UNDOCUMENTED_CASE_STATUSES)(
    "rejects undocumented list status %s",
    (status) => {
      expect(safeParseListComplianceCasesQuery({ status }).success).toBe(false);
    },
  );
});

describe("listOfficerComplianceCasesQuerySchema", () => {
  it("accepts page, limit, and live OpenAPI status", () => {
    expect(
      listOfficerComplianceCasesQuerySchema.parse({
        status: "assigned",
        page: 2,
        limit: 10,
      }),
    ).toEqual({
      status: "ASSIGNED",
      page: 2,
      limit: 10,
      pageSize: 10,
    });
  });

  it("accepts the live OpenAPI officer list status filter", () => {
    expect(
      listOfficerComplianceCasesQuerySchema.parse({ status: "assigned" }),
    ).toMatchObject({ status: "ASSIGNED" });
  });

  it("rejects undocumented officer list filters", () => {
    expect(
      safeParseListOfficerComplianceCasesQuery({ organizationId: "org_1" })
        .success,
    ).toBe(false);
  });
});

describe("listSuspiciousReportsQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListSuspiciousReportsQuery({})).toMatchObject({
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it.each(CONTRACT_REPORT_LIST_STATUSES)(
    "forwards documented list status %s",
    (status) => {
      expect(listSuspiciousReportsQuerySchema.parse({ status })).toMatchObject({
        status,
      });
    },
  );

  it.each(UNDOCUMENTED_REPORT_STATUSES)(
    "rejects undocumented list status %s",
    (status) => {
      expect(safeParseListSuspiciousReportsQuery({ status }).success).toBe(
        false,
      );
    },
  );
});

describe("compliance list URL parsers", () => {
  it("defaults alerts to OPEN and reports to RECEIVED", () => {
    expect(parseComplianceAlertsListUrlQuery({})).toMatchObject({
      status: "OPEN",
      page: 1,
      pageSize: 20,
    });
    expect(parseSuspiciousReportsListUrlQuery({})).toMatchObject({
      status: "RECEIVED",
      page: 1,
      pageSize: 20,
    });
  });

  it("drops undocumented URL statuses instead of sending them", () => {
    expect(
      parseComplianceAlertsListUrlQuery({ status: "DRAFT" }).status,
    ).toBe("OPEN");
    expect(
      parseComplianceCasesListUrlQuery({ status: "OPEN" }).status,
    ).toBeUndefined();
    expect(
      parseSuspiciousReportsListUrlQuery({ status: "PENDING" }).status,
    ).toBe("RECEIVED");
  });
});

describe("compliance workflow gates", () => {
  it("lets OPEN alerts acknowledge and escalate", () => {
    expect(complianceAlertActions("OPEN")).toEqual({
      acknowledge: true,
      escalate: true,
    });
  });

  it("lets ACKNOWLEDGED and UNDER_REVIEW escalate only", () => {
    expect(complianceAlertActions("ACKNOWLEDGED").acknowledge).toBe(false);
    expect(complianceAlertActions("ACKNOWLEDGED").escalate).toBe(true);
    expect(complianceAlertActions("UNDER_REVIEW").escalate).toBe(true);
  });

  it("does not unlock alert actions for undocumented statuses", () => {
    expect(complianceAlertActions("CLOSED")).toEqual({
      acknowledge: false,
      escalate: false,
    });
  });

  it("lets investigation-path cases resolve and resolved cases close", () => {
    expect(complianceCaseActions("INVESTIGATION").resolve).toBe(true);
    expect(complianceCaseActions("RESOLVED").close).toBe(true);
    expect(complianceCaseActions("CLOSED").assign).toBe(false);
  });
});
