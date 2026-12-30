import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("UID rules list load", () => {
  it("does not fan out product lists while rendering the rules page", () => {
    const source = readFileSync(
      resolve("features/uid-policies/UidPoliciesListPage.tsx"),
      "utf8",
    );
    expect(source).not.toContain("listAllProducts");
    expect(source).not.toContain("listActiveUidPoliciesForFeature");
  });
});
