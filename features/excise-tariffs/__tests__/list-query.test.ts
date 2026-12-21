import { describe, expect, it } from "vitest";
import {
  exciseTariffActiveFacetOptions,
  parseExciseTariffsListUrlQuery,
} from "@/features/excise-tariffs/list-query";
import { safeParseListExciseTariffsQuery } from "@/features/excise-tariffs/schemas";

describe("excise tariffs list url query", () => {
  it("includes inactive tariffs by default", () => {
    expect(parseExciseTariffsListUrlQuery()).toEqual({ includeInactive: true });
  });

  it.each(["false", "FALSE", " false "])("treats includeInactive=%s as active only", (value) => {
    expect(parseExciseTariffsListUrlQuery({ includeInactive: value })).toEqual({
      includeInactive: false,
    });
  });

  it.each(["true", "1", "yes", ""])("treats includeInactive=%s as all", (value) => {
    expect(parseExciseTariffsListUrlQuery({ includeInactive: value })).toEqual({
      includeInactive: true,
    });
  });

  it("produces a value the API list query accepts", () => {
    const parsed = parseExciseTariffsListUrlQuery({ includeInactive: "false" });
    expect(safeParseListExciseTariffsQuery(parsed).success).toBe(true);
  });

  it("offers only the active-only facet option", () => {
    expect(exciseTariffActiveFacetOptions("en").map((option) => option.value)).toEqual([
      "false",
    ]);
  });

  it("rejects undocumented list filters", () => {
    expect(safeParseListExciseTariffsQuery({ status: "ACTIVE" }).success).toBe(false);
  });
});
