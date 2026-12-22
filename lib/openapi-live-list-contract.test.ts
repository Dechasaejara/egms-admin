import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ORGANIZATION_LIST_TYPES } from "@/features/organizations/organizations-list";
import { COMPLIANCE_SEVERITIES } from "@/features/compliance/schemas";
import { PRODUCT_VARIANT_LIST_STATUSES } from "@/features/catalog/schemas";

type PathEntry = { get?: { parameters?: Array<{ name: string; in?: string }> } };

const openapi = JSON.parse(
  readFileSync(resolve(process.cwd(), "data/openapi.live.json"), "utf8"),
) as {
  pathCount: number;
  paths: Record<string, PathEntry>;
  dto: Record<
    string,
    { properties: string[]; required: string[]; enums: Record<string, string[]> }
  >;
};

function findPath(suffix: string) {
  const path = Object.keys(openapi.paths).find((key) => key.endsWith(suffix));
  if (!path) throw new Error(`OpenAPI path ending with ${suffix} not found`);
  return path;
}

function queryNames(path: string) {
  const params = openapi.paths[path]?.get?.parameters ?? [];
  return params.map((param) => param.name);
}

describe("live OpenAPI list query contracts", () => {
  it("fixture covers the live 381-path pull", () => {
    expect(openapi.pathCount).toBe(381);
  });

  it("GET /organizations exposes search, status, organizationType", () => {
    expect(queryNames("/api/v1/organizations").sort()).toEqual(
      ["organizationType", "search", "status"].sort(),
    );
    expect([...ORGANIZATION_LIST_TYPES]).toEqual(
      openapi.dto.CreateOrganizationDto.enums.organizationType,
    );
  });

  it("GET /products/organization/{id} exposes variantStatus", () => {
    expect(queryNames("/api/v1/products/organization/{organizationId}")).toEqual(
      expect.arrayContaining([
        "status",
        "goodsCategoryId",
        "search",
        "variantStatus",
      ]),
    );
    expect([...PRODUCT_VARIANT_LIST_STATUSES]).toEqual(
      openapi.dto.UpdateProductVariantDto.enums.status,
    );
  });

  it("GET /compliance/alerts exposes status + severity (not organizationId)", () => {
    expect(queryNames("/api/v1/compliance/alerts").sort()).toEqual(
      ["severity", "status"].sort(),
    );
    expect([...COMPLIANCE_SEVERITIES]).toEqual(["LOW", "MEDIUM", "HIGH", "CRITICAL"]);
  });

  it("GET /compliance/cases and officer cases expose status only", () => {
    expect(queryNames("/api/v1/compliance/cases")).toEqual(["status"]);
    expect(queryNames("/api/v1/compliance/officer/cases")).toEqual(["status"]);
  });

  it("GET uid-policies exposes status only (no organizationId)", () => {
    expect(queryNames(findPath("/uid-policies"))).toEqual(["status"]);
  });

  it("GET audit-events exposes actorUserId", () => {
    expect(queryNames(findPath("/audit-events"))).toEqual(
      expect.arrayContaining([
        "organizationId",
        "resourceType",
        "action",
        "actorUserId",
        "from",
        "to",
      ]),
    );
  });

  it("org edge gateway/device lists have no query filters in OpenAPI", () => {
    expect(
      queryNames("/api/v1/organizations/{organizationId}/edge-gateways"),
    ).toEqual([]);
    expect(
      queryNames("/api/v1/organizations/{organizationId}/edge-devices"),
    ).toEqual([]);
  });
});
