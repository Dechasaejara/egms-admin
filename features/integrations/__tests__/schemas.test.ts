import { describe, expect, it } from "vitest";
import { parseIntegrationsListUrlQuery } from "@/features/integrations/schemas";
import {
  INTEGRATION_READ_PERMISSION,
  integrationRequestSchema,
  listIntegrationRequestsQuerySchema,
  parseListIntegrationRequestsQuery,
  safeParseListIntegrationRequestsQuery,
} from "@/features/integrations/schemas";

const UNDOCUMENTED_LIST_FILTERS = [
  { status: "SUCCESS" },
  { status: "FAILED" },
  { operation: "LICENSE_APPROVED" },
  { systemCode: "SIGTAS" },
  { q: "echo" },
] as const;

describe("integration request schema", () => {
  it("parses a live GET /admin/integration-requests row", () => { // pragma: allowlist secret
    expect(
      integrationRequestSchema.parse({
        id: "int_1",
        operation: "LICENSE_APPROVED",
        status: "SUCCESS",
        correlationId: "corr_1",
        systemCode: "ERP",
      }),
    ).toMatchObject({ id: "int_1", status: "SUCCESS" });
  });

  it("rejects a request payload missing id", () => {
    expect(
      integrationRequestSchema.safeParse({ operation: "LICENSE_APPROVED" })
        .success,
    ).toBe(false);
  });
});

describe("listIntegrationRequestsQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListIntegrationRequestsQuery({})).toEqual({
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("accepts page and limit and mirrors limit onto pageSize", () => {
    expect(
      listIntegrationRequestsQuerySchema.parse({ page: "2", limit: "50" }),
    ).toEqual({
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it.each(UNDOCUMENTED_LIST_FILTERS)(
    "rejects undocumented integration list filter %j",
    (filter) => {
      expect(safeParseListIntegrationRequestsQuery(filter).success).toBe(false);
    },
  );

  it("rejects page below 1 and limit above 100", () => {
    expect(safeParseListIntegrationRequestsQuery({ page: 0 }).success).toBe(
      false,
    );
    expect(safeParseListIntegrationRequestsQuery({ limit: 101 }).success).toBe(
      false,
    );
  });
});

describe("integrations list URL parser", () => {
  it("defaults page and pageSize", () => {
    expect(parseIntegrationsListUrlQuery({})).toEqual({
      page: 1,
      pageSize: 20,
    });
  });

  it("reads page and pageSize from the URL", () => {
    expect(
      parseIntegrationsListUrlQuery({ page: "3", pageSize: "50" }),
    ).toEqual({
      page: 3,
      pageSize: 50,
    });
  });
});

describe("integrations permission codes", () => {
  it("locks /integrations to factory-device:manage", () => {
    expect(INTEGRATION_READ_PERMISSION).toBe("factory-device:manage");
  });
});
