import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { toSelectOptions, type DropdownOption } from "@/lib/dropdown-options";

const ROOT = path.resolve(__dirname, "..");

function readUi(file: string) {
  return readFileSync(path.join(ROOT, "components/ui", file), "utf8");
}

describe("toSelectOptions", () => {
  it("keeps searchText for filtering and does not map it to visible description", () => {
    const options: DropdownOption[] = [
      {
        value: "printer",
        label: "Printer",
        searchText: "PRINTER",
      },
      {
        value: "role-1",
        label: "Operator (OPERATOR)",
        searchText: "Operator OPERATOR",
      },
    ];

    expect(toSelectOptions(options)).toEqual([
      {
        value: "printer",
        label: "Printer",
        searchText: "PRINTER",
      },
      {
        value: "role-1",
        label: "Operator (OPERATOR)",
        searchText: "Operator OPERATOR",
      },
    ]);
  });

  it("passes an explicit description through without using searchText as the visible line", () => {
    expect(
      toSelectOptions([
        {
          value: "et",
          label: "Ethiopia",
          description: "Addis Ababa",
          searchText: "ET ETH Ethiopia አዲስ",
        },
      ]),
    ).toEqual([
      {
        value: "et",
        label: "Ethiopia",
        description: "Addis Ababa",
        searchText: "ET ETH Ethiopia አዲስ",
      },
    ]);
  });

  it("omits blank description and searchText", () => {
    expect(
      toSelectOptions([
        {
          value: "x",
          label: "Only label",
          description: "   ",
          searchText: "",
        },
      ]),
    ).toEqual([{ value: "x", label: "Only label" }]);
  });
});

describe("Dropdown shared wrappers do not reintroduce visible searchText", () => {
  it("Dropdown uses toSelectOptions and never assigns searchText to description", () => {
    const source = readUi("Dropdown.tsx");
    expect(source).toContain('from "@/lib/dropdown-options"');
    expect(source).toContain("toSelectOptions(options)");
    expect(source).not.toMatch(/description:\s*option\.searchText/);
    expect(source).toContain("DropdownField");
    expect(source).toContain("<Field label={label} required={props.required} optional={!props.required}>");
  });

  it("ServerGridFacetSelect does not wrap Dropdown in Field or map searchText to description", () => {
    const source = readUi("ServerGridFacetSelect.tsx");
    expect(source).toContain("<Dropdown");
    expect(source).not.toContain("<Field");
    expect(source).not.toContain("searchText");
    expect(source).toContain('className="agency-data-grid-facet"');
  });

  it("ServerListToolbar forwards facet options unchanged into ServerGridFacetSelect", () => {
    const source = readUi("ServerListToolbar.tsx");
    expect(source).toContain("options={facet.options}");
    expect(source).toContain("<ServerGridFacetSelect");
    expect(source).not.toContain("searchText");
    expect(source).not.toContain("description:");
  });
});
