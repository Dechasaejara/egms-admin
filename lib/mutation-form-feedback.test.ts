import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("mutation form feedback", () => {
  it("renders server errors inline instead of toast-only", () => {
    const source = readFileSync(resolve("components/ui/MutationForm.tsx"), "utf8");
    expect(source).toContain("<FormErrors");
    expect(source).toContain("actionFeedbackError(locale, state)");
    expect(source).not.toContain("error: actionFeedbackError(locale, state)");
  });
});
