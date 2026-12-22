import { describe, expect, it } from "vitest";
import {
  canCreateReports,
  canReadReports,
} from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/api/types";
import { parseReportsListUrlQuery } from "@/features/reports/schemas";
import {
  REPORT_CREATE_PERMISSION,
  REPORT_FORMATS,
  REPORT_JOB_STATUSES,
  REPORT_READ_PERMISSION,
  listReportJobsQuerySchema,
  parseListReportJobsQuery,
  reportDefinitionSchema,
  reportFormatSchema,
  reportJobSchema,
  reportJobStatusSchema,
  runReportInputSchema,
  safeParseListReportJobsQuery,
  safeParseReportDefinition,
  safeParseReportJob,
  safeParseRunReportInput,
} from "@/features/reports/schemas";

const CONTRACT_FORMATS = ["json", "csv"] as const;
const CONTRACT_JOB_STATUSES = [
  "QUEUED",
  "COMPLETED",
  "FAILED",
  "EXPIRED",
  "CANCELLED",
] as const;
const UNDOCUMENTED_FORMATS = ["xlsx", "pdf", "xml"] as const;
const UNDOCUMENTED_JOB_STATUSES = ["RUNNING", "PENDING", "SUCCESS"] as const;
const UNDOCUMENTED_LIST_FILTERS = [
  { status: "COMPLETED" },
  { reportCode: "STAMP_USAGE" },
  { format: "csv" },
  { q: "export" },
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

describe("report enums", () => {
  it("locks documented format and job status values", () => {
    expect([...REPORT_FORMATS]).toEqual([...CONTRACT_FORMATS]);
    expect(reportFormatSchema.options).toEqual([...CONTRACT_FORMATS]);
    expect([...REPORT_JOB_STATUSES]).toEqual([...CONTRACT_JOB_STATUSES]);
    expect(reportJobStatusSchema.options).toEqual([...CONTRACT_JOB_STATUSES]);
  });

  it.each(CONTRACT_FORMATS)("accepts documented format %s", (format) => {
    expect(reportFormatSchema.parse(format)).toBe(format);
  });

  it.each(UNDOCUMENTED_FORMATS)("rejects undocumented format %s", (format) => {
    expect(reportFormatSchema.safeParse(format).success).toBe(false);
  });

  it.each(CONTRACT_JOB_STATUSES)("accepts documented job status %s", (status) => {
    expect(reportJobStatusSchema.parse(status)).toBe(status);
  });

  it.each(UNDOCUMENTED_JOB_STATUSES)(
    "rejects undocumented job status %s",
    (status) => {
      expect(reportJobStatusSchema.safeParse(status).success).toBe(false);
    },
  );
});

describe("report payloads", () => {
  it("parses a documented GET /reports/definitions row", () => {
    expect(
      reportDefinitionSchema.parse({
        code: "STAMP_USAGE",
        nameEn: "Stamp usage",
        nameAm: "የማህተም አጠቃቀም",
        formats: ["csv", "json"],
      }),
    ).toMatchObject({ code: "STAMP_USAGE" });
  });

  it("rejects a definition missing code", () => {
    expect(safeParseReportDefinition({ name: "Stamp usage" }).success).toBe(
      false,
    );
  });

  it("parses a documented GET /reports/jobs/{id} payload", () => {
    expect(
      reportJobSchema.parse({
        id: "job_1",
        status: "QUEUED",
        reportCode: "STAMP_USAGE",
        format: "csv",
      }),
    ).toMatchObject({ id: "job_1", status: "QUEUED" });
  });

  it("rejects a job payload missing id", () => {
    expect(safeParseReportJob({ status: "QUEUED" }).success).toBe(false);
  });
});

describe("runReportInputSchema", () => {
  it("accepts documented POST /reports/{code}/run fields", () => {
    expect(
      runReportInputSchema.parse({
        format: "csv",
        parameters: { from: "2026-01-01", organizationId: "org_1" },
      }),
    ).toMatchObject({ format: "csv" });
  });

  it("rejects undocumented run format", () => {
    expect(safeParseRunReportInput({ format: "xlsx" }).success).toBe(false);
  });
});

describe("listReportJobsQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListReportJobsQuery({})).toEqual({
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("accepts page and limit and mirrors limit onto pageSize", () => {
    expect(listReportJobsQuerySchema.parse({ page: "2", limit: "50" })).toEqual({
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it.each(UNDOCUMENTED_LIST_FILTERS)(
    "rejects undocumented report job list filter %j",
    (filter) => {
      expect(safeParseListReportJobsQuery(filter).success).toBe(false);
    },
  );

  it("rejects page below 1 and limit above 100", () => {
    expect(safeParseListReportJobsQuery({ page: 0 }).success).toBe(false);
    expect(safeParseListReportJobsQuery({ limit: 101 }).success).toBe(false);
  });
});

describe("reports list URL parser", () => {
  it("defaults page and pageSize and keeps run", () => {
    expect(parseReportsListUrlQuery({ run: "STAMP_USAGE" })).toEqual({
      page: 1,
      pageSize: 20,
      limit: 20,
      run: "STAMP_USAGE",
    });
  });
});

describe("report permission gates", () => {
  it("locks report:read and report:create", () => {
    expect(REPORT_READ_PERMISSION).toBe("report:read");
    expect(REPORT_CREATE_PERMISSION).toBe("report:create");
    expect(canReadReports(actor(["report:read"]))).toBe(true);
    expect(canCreateReports(actor(["report:create"]))).toBe(true);
    expect(canReadReports(actor(["notification:read"]))).toBe(false);
    expect(canCreateReports(actor(["report:read"]))).toBe(false);
  });
});
