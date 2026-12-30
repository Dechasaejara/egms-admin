import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("product registration form", () => {
  it("collects production lines and keeps validation on the form", () => {
    const form = readFileSync(
      resolve("features/catalog/forms/CreateProductForm.tsx"),
      "utf8",
    );
    const action = readFileSync(resolve("features/catalog/actions.ts"), "utf8");
    expect(form).toContain('name="productionLineIds"');
    expect(form).toContain('validateKey="product"');
    expect(action).toContain("productionLineIds");
    expect(action).toContain("catalog.productionLinesRequired");
  });
});
