import { describe, expect, it } from "vitest";
import { isValidEgmsUsername } from "@/lib/validation/username";

describe("isValidEgmsUsername", () => {
  it("accepts doc-style login ids", () => {
    expect(isValidEgmsUsername("john.doe")).toBe(true);
    expect(isValidEgmsUsername("officer.abebe")).toBe(true);
    expect(isValidEgmsUsername("eden.eshetu")).toBe(true);
    expect(isValidEgmsUsername("a1")).toBe(true);
  });

  it("rejects spaces and other invalid shapes", () => {
    expect(isValidEgmsUsername("eden eshetu")).toBe(false);
    expect(isValidEgmsUsername("a")).toBe(false);
    expect(isValidEgmsUsername("")).toBe(false);
    expect(isValidEgmsUsername("user@name")).toBe(false);
  });

  it("trims before checking so padded valid ids pass", () => {
    expect(isValidEgmsUsername(" eden.eshetu ")).toBe(true);
  });
});
