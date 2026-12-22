import { describe, expect, it } from "vitest";
import { hasAdminSystem } from "@/lib/auth/permissions"; // pragma: allowlist secret
import type { AuthUser } from "@/lib/api/types";
import { parseWorkflowsListUrlQuery } from "@/features/workflows/schemas";
import {
  WORKFLOW_PERMISSION,
  listWorkflowsQuerySchema,
  parseListWorkflowsQuery,
  safeParseListWorkflowsQuery,
  safeParseUpsertWorkflowInput,
  safeParseWorkflowDefinition,
  safeParseWorkflowInstance,
  upsertWorkflowInputSchema,
  workflowDefinitionSchema,
  workflowInstanceSchema,
} from "@/features/workflows/schemas";

const UNDOCUMENTED_LIST_FILTERS = [
  { status: "ACTIVE" },
  { entityType: "LICENSE" },
  { isActive: true },
  { q: "license" },
] as const;

const documentedWorkflow = {
  code: "LICENSE_APPROVAL",
  name: "License approval",
  entityType: "LICENSE",
  isActive: true,
};

function actor(permissions: string[]): AuthUser {
  return {
    id: "user_1",
    email: "ops@example.test",
    username: "ops",
    userType: "PLATFORM_ADMIN", // pragma: allowlist secret
    permissions,
  } as AuthUser;
}

describe("workflow schemas", () => {
  it("parses a documented GET /admin/workflows row", () => { // pragma: allowlist secret
    expect(workflowDefinitionSchema.parse(documentedWorkflow)).toMatchObject(
      documentedWorkflow,
    );
  });

  it("rejects a definition missing code, name, or entityType", () => {
    expect(
      safeParseWorkflowDefinition({ name: "License", entityType: "LICENSE" })
        .success,
    ).toBe(false);
  });

  it("parses a documented GET /admin/workflow-instances row", () => { // pragma: allowlist secret
    expect(
      workflowInstanceSchema.parse({
        id: "wfi_1",
        workflowCode: "LICENSE_APPROVAL",
        entityType: "LICENSE",
        status: "RUNNING",
      }),
    ).toMatchObject({ id: "wfi_1", workflowCode: "LICENSE_APPROVAL" });
  });

  it("rejects an instance missing id", () => {
    expect(safeParseWorkflowInstance({ workflowCode: "LICENSE_APPROVAL" }).success).toBe(
      false,
    );
  });
});

describe("upsertWorkflowInputSchema", () => {
  it("accepts documented PUT /admin/workflows fields", () => { // pragma: allowlist secret
    expect(upsertWorkflowInputSchema.parse(documentedWorkflow)).toMatchObject(
      documentedWorkflow,
    );
  });

  it("rejects upsert input missing entityType", () => {
    expect(
      safeParseUpsertWorkflowInput({
        code: "LICENSE_APPROVAL",
        name: "License approval",
      }).success,
    ).toBe(false);
  });
});

describe("listWorkflowsQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListWorkflowsQuery({})).toEqual({
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("accepts page and limit and mirrors limit onto pageSize", () => {
    expect(listWorkflowsQuerySchema.parse({ page: "2", limit: "50" })).toEqual({
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it.each(UNDOCUMENTED_LIST_FILTERS)(
    "rejects undocumented workflow list filter %j",
    (filter) => {
      expect(safeParseListWorkflowsQuery(filter).success).toBe(false);
    },
  );

  it("rejects page below 1 and limit above 100", () => {
    expect(safeParseListWorkflowsQuery({ page: 0 }).success).toBe(false);
    expect(safeParseListWorkflowsQuery({ limit: 101 }).success).toBe(false);
  });
});

describe("workflows list URL parser", () => {
  it("defaults page and pageSize", () => {
    expect(parseWorkflowsListUrlQuery({})).toEqual({
      page: 1,
      pageSize: 20,
      limit: 20,
    });
  });
});

describe("workflow permission gate", () => {
  it("locks admin:system for /workflows", () => { // pragma: allowlist secret
    expect(WORKFLOW_PERMISSION).toBe("admin:system"); // pragma: allowlist secret
    expect(hasAdminSystem(actor(["admin:system"]))).toBe(true); // pragma: allowlist secret
    expect(hasAdminSystem(actor(["report:read"]))).toBe(false); // pragma: allowlist secret
  });
});
