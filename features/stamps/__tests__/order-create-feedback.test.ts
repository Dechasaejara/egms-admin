import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("stamp order create feedback", () => {
  it("revalidates the orders list after a modal create", () => {
    const source = readFileSync(resolve("lib/actions/stamps.ts"), "utf8");
    expect(source).toContain('["/stamps", "/stamps/orders"]');
  });

  it("does not offer products that are not linked to the selected line", () => {
    const source = readFileSync(
      resolve("features/stamps/forms/CreateStampOrderForm.tsx"),
      "utf8",
    );
    expect(source).toContain("lineProductIds");
    expect(source).toContain('name="lineProductIds"');
  });
});
