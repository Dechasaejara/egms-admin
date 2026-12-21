import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(__dirname, "..");

function readUi(file: string) {
  return readFileSync(path.join(ROOT, "components/ui", file), "utf8");
}

describe("server list toolbar design-system classes", () => {
  it("renders search with agency-data-grid search classes", () => {
    const source = readUi("ServerGridSearch.tsx");
    expect(source).toContain('className="agency-data-grid-search"');
    expect(source).toContain('className="agency-data-grid-search-input"');
    expect(source).toContain('className="agency-data-grid-search-clear"');
    expect(source).not.toMatch(/className="data-grid-search/);
  });

  it("renders facets with agency-data-grid facet classes", () => {
    const source = readUi("ServerGridFacetSelect.tsx");
    expect(source).toContain('className="agency-data-grid-facet"');
    expect(source).toContain('className="agency-data-grid-facet-control"');
    expect(source).not.toMatch(/className="data-grid-facet/);
    expect(source).not.toContain("<Field");
    expect(source).toContain("placeholder={placeholder ?? fieldLabel}");
  });

  it("uses the facet field name as the empty filter label", () => {
    const source = readUi("ServerListToolbar.tsx");
    expect(source).toContain(
      "placeholder={facet.label ?? facet.ariaLabel ?? facet.placeholder}",
    );
  });

  it("defaults every grid to the documented page-size options", () => {
    const source = readFileSync(
      path.join(ROOT, "components/ui/data-grid/DataGrid.tsx"),
      "utf8",
    );
    expect(source).toContain("PAGE_SIZE_OPTIONS");
    expect(source).toContain("DEFAULT_PAGE_SIZE");
    expect(source).toContain("pageSizeOptions={pageSizeOptions}");
    expect(source).toContain("initialPageSize={initialPageSize}");
  });

  it("targets live agency-data-grid chrome in app CSS", () => {
    const css = readFileSync(path.join(ROOT, "app/globals.css"), "utf8");
    expect(css).toContain(".agency-data-grid-toolbar-btn-text.agency-button");
    expect(css).toContain(".agency-data-grid-page-size .agency-select-trigger");
    expect(css).toContain(".agency-data-grid-toolbar-start");
    expect(css).toContain("align-items: center");
    expect(css).toContain(".agency-data-grid-head-label");
    expect(css).toContain("padding-inline: 1rem");
    expect(css).toContain(".agency-data-grid-cell-num");
    expect(css).toContain("width: 3.75rem");
    expect(css).toContain(".orgs-list-grid .agency-data-grid-table");
    expect(css).toContain("min-width: 79rem");
    expect(css).not.toMatch(/(?<!agency-)\.data-grid-/);
    expect(css).not.toMatch(/(?<!agency-)\.data-grid(?![\w-])/);
  });

  it("keeps organizations list headers on the matching field labels", () => {
    const source = readFileSync(
      path.join(ROOT, "features/organizations/OrganizationsListGrid.tsx"),
      "utf8",
    );
    expect(source).toContain("organizationListColumns(locale)");
    expect(source).toContain("organization.kycStatus");
    expect(source).not.toContain('t(locale, "orgs.title")');
  });
});

