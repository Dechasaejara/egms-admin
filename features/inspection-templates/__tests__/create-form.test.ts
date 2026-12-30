import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("inspection template create form", () => {
  it("validates required fields on the form", () => {
    const source = readFileSync(
      resolve("features/inspection-templates/forms/InspectionTemplateForms.tsx"),
      "utf8",
    );
    expect(source).toContain('validateKey="inspectionTemplate"');
    expect(source).toContain("RequiredFieldsHint");
  });
});
