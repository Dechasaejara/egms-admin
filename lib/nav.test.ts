import { describe, expect, it } from "vitest";
import {
  currentNavHref,
  isCurrentNavItem,
  resolveNavPath,
} from "@/lib/nav";

describe("resolveNavPath", () => {
  it("strips hash and query", () => {
    expect(resolveNavPath("/roles?tab=permissions")).toBe("/roles");
    expect(resolveNavPath("/account#appearance")).toBe("/account");
  });

  it("leaves direct nav routes unchanged", () => {
    expect(resolveNavPath("/")).toBe("/");
    expect(resolveNavPath("/organizations")).toBe("/organizations");
    expect(resolveNavPath("/stamps/orders")).toBe("/stamps/orders");
    expect(resolveNavPath("/stamps/batches")).toBe("/stamps/batches");
    expect(resolveNavPath("/users")).toBe("/users");
    expect(resolveNavPath("/audit")).toBe("/audit");
  });

  it("does not rewrite stamp child routes via the /stamps alias", () => {
    expect(resolveNavPath("/stamps/batches")).toBe("/stamps/batches");
    expect(resolveNavPath("/stamps/orders/abc")).toBe("/stamps/orders/abc");
    expect(resolveNavPath("/stamps/batches")).not.toBe("/stamps/orders/batches");
  });

  it("maps orphan and legacy aliases", () => {
    expect(resolveNavPath("/onboarding")).toBe("/organizations");
    expect(resolveNavPath("/onboarding/step")).toBe("/organizations/step");
    expect(resolveNavPath("/stamps")).toBe("/stamps/orders");
    expect(resolveNavPath("/stamps/jobs/job-1")).toBe("/stamps/batches/job-1");
    expect(resolveNavPath("/uid-batches")).toBe("/stamps/batches");
    expect(resolveNavPath("/uid-batches/id-1")).toBe("/stamps/batches/id-1");
    expect(resolveNavPath("/categories")).toBe("/reference/categories");
    expect(resolveNavPath("/permissions")).toBe("/roles");
    expect(resolveNavPath("/reference")).toBe("/reference/languages");
    expect(resolveNavPath("/verification/risk")).toBe("/compliance-rules");
    expect(resolveNavPath("/production")).toBe("/stamps/orders");
    expect(resolveNavPath("/reports")).toBe("/audit");
    expect(resolveNavPath("/reports/jobs/abc")).toBe("/audit/jobs/abc");
    expect(resolveNavPath("/notifications/preferences")).toBe(
      "/notifications/ops",
    );
  });
});

describe("currentNavHref / isCurrentNavItem", () => {
  it("matches direct and nested detail routes to the longest nav href", () => {
    expect(currentNavHref("/")).toBe("/");
    expect(currentNavHref("/organizations")).toBe("/organizations");
    expect(
      currentNavHref("/organizations/11111111-1111-1111-8111-111111111111"),
    ).toBe("/organizations");
    expect(currentNavHref("/stamps/orders")).toBe("/stamps/orders");
    expect(
      currentNavHref("/stamps/orders/22222222-2222-2222-8222-222222222222"),
    ).toBe("/stamps/orders");
    expect(currentNavHref("/stamps/batches")).toBe("/stamps/batches");
    expect(currentNavHref("/users")).toBe("/users");
    expect(currentNavHref("/audit")).toBe("/audit");
  });

  it("resolves aliases before matching", () => {
    expect(currentNavHref("/onboarding")).toBe("/organizations");
    expect(currentNavHref("/stamps")).toBe("/stamps/orders");
    expect(currentNavHref("/stamps/jobs/job-9")).toBe("/stamps/batches");
    expect(currentNavHref("/production")).toBe("/stamps/orders");
    expect(currentNavHref("/reports/jobs/1")).toBe("/audit");
    expect(currentNavHref("/notifications/preferences")).toBe(
      "/notifications/ops",
    );
    expect(isCurrentNavItem("/organizations", "/onboarding")).toBe(true);
    expect(isCurrentNavItem("/stamps/orders", "/stamps")).toBe(true);
    expect(isCurrentNavItem("/stamps/batches", "/stamps/jobs/x")).toBe(true);
  });

  it("keeps facilities nested paths on Facilities", () => {
    expect(
      currentNavHref(
        "/facilities/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/production-lines/line-1/runs/run-1",
      ),
    ).toBe("/facilities");
  });
});
