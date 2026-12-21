import { describe, expect, it } from "vitest";
import {
  checkClientApiImport,
  checkListSource,
  extractJsxOpeningTags,
} from "../scripts/lib/check-lists-rules.mjs";

const PAGE = "features/widgets/WidgetsListPage.tsx";
const GRID = "features/widgets/WidgetsListGrid.tsx";

function grid(attrs: string) {
  return `export function X() { return (\n<DataGrid\n  locale={locale}\n${attrs}\n/>\n); }`;
}

describe("check-lists rule A: serverPagination requires SERVER_LIST_GRID_FEATURES", () => {
  it("fails features={LIST_GRID_FEATURES} with serverPagination", () => {
    const errors = checkListSource(
      PAGE,
      grid("  features={LIST_GRID_FEATURES}\n  serverPagination={sp}"),
    );
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain(PAGE);
    expect(errors[0]).toContain("(A)");
  });

  it("fails spread of LIST_GRID_FEATURES with serverPagination", () => {
    const errors = checkListSource(
      PAGE,
      grid("  features={{ ...LIST_GRID_FEATURES, edit: false }}\n  serverPagination={sp}"),
    );
    expect(errors.some((e) => e.endsWith("(A)"))).toBe(true);
  });

  it("allows SERVER_LIST_GRID_FEATURES with serverPagination", () => {
    expect(
      checkListSource(
        PAGE,
        grid("  features={{ ...SERVER_LIST_GRID_FEATURES, edit: false }}\n  serverPagination={sp}"),
      ),
    ).toEqual([]);
  });

  it("allows client LIST_GRID_FEATURES on grids without serverPagination", () => {
    expect(
      checkListSource(PAGE, grid("  features={LIST_GRID_FEATURES}\n  rows={rows}")),
    ).toEqual([]);
  });

  it("allows a conditional server/client features switch", () => {
    expect(
      checkListSource(
        PAGE,
        grid(
          "  features={{ ...(serverList ? SERVER_LIST_GRID_FEATURES : LIST_GRID_FEATURES) }}\n  serverPagination={sp}",
        ),
      ),
    ).toEqual([]);
  });

  it("checks each grid separately in a mixed file", () => {
    const text = `${grid("  features={SERVER_LIST_GRID_FEATURES}\n  serverPagination={sp}")}\n${grid("  features={LIST_GRID_FEATURES}\n  rows={nested}")}`;
    expect(checkListSource(PAGE, text)).toEqual([]);
  });

  it("falls back to a file-level check when features are passed through a wrapper", () => {
    const text = `const sp = serverPagination;\n<Wrapper features={LIST_GRID_FEATURES} />`;
    const errors = checkListSource(PAGE, text);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("(A)");
  });
});

describe("check-lists rule B: searchValues with SERVER_LIST_GRID_FEATURES", () => {
  it("fails dead client search", () => {
    const errors = checkListSource(
      PAGE,
      grid(
        "  features={SERVER_LIST_GRID_FEATURES}\n  searchValues={rows.map((r) => r.name)}",
      ),
    );
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("(B)");
    expect(errors[0]).toContain(PAGE);
  });

  it("allows searchValues with client LIST_GRID_FEATURES and no server paging", () => {
    expect(
      checkListSource(
        PAGE,
        grid("  features={LIST_GRID_FEATURES}\n  searchValues={rows.map((r) => r.name)}"),
      ),
    ).toEqual([]);
  });

  it("allows searchValues gated off for server lists", () => {
    expect(
      checkListSource(
        PAGE,
        grid(
          "  features={{ ...(serverList ? SERVER_LIST_GRID_FEATURES : LIST_GRID_FEATURES) }}\n  searchValues={serverList ? undefined : rows.map((r) => r.name)}",
        ),
      ),
    ).toEqual([]);
  });
});

describe("check-lists rule C: searchValues with serverPagination", () => {
  it("fails client search on a server page", () => {
    const errors = checkListSource(
      PAGE,
      grid(
        "  features={NESTED_GRID_FEATURES}\n  serverPagination={sp}\n  searchValues={rows.map((r) => r.name)}",
      ),
    );
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("(C)");
  });

  it("ignores searchValues strings that only mention serverPagination in other props", () => {
    expect(
      checkListSource(PAGE, grid("  title={`serverPagination`}\n  searchValues={values}")),
    ).toEqual([]);
  });
});

describe("check-lists rule E: filterable columns on server-driven lists", () => {
  const withFilterable = (features: string) =>
    grid(`  features={${features}}\n  columns={[{ id: "a", label: "A", filterable: true }]}`);

  it("fails filterable: true in a ListGrid using SERVER_LIST_GRID_FEATURES", () => {
    const errors = checkListSource(GRID, withFilterable("SERVER_LIST_GRID_FEATURES"));
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain(GRID);
    expect(errors[0]).toContain("(E)");
  });

  it("fails filterable: true in a PageContent using serverPagination", () => {
    const file = "features/widgets/components/WidgetsPageContent.tsx";
    const text = `${grid("  features={SERVER_LIST_GRID_FEATURES}\n  serverPagination={sp}\n  columns={[{ id: \"a\", filterable: true }]}")}`;
    expect(checkListSource(file, text).some((e) => e.endsWith("(E)"))).toBe(true);
  });

  it("allows filterable: true on client-only list grids", () => {
    expect(checkListSource(GRID, withFilterable("LIST_GRID_FEATURES"))).toEqual([]);
  });

  it("does not apply to files outside ListGrid/ListPage/PageContent", () => {
    expect(
      checkListSource(
        "features/widgets/components/WidgetPicker.tsx",
        withFilterable("SERVER_LIST_GRID_FEATURES"),
      ),
    ).toEqual([]);
  });
});

describe("check-lists page protocol (D) and retained checks", () => {
  const route = "app/(app)/widgets/page.tsx";

  it("requires SERVER_LIST_GRID_FEATURES with ServerListToolbar on route pages", () => {
    const errors = checkListSource(route, "<ServerListToolbar />");
    expect(errors).toEqual([
      `${route}: ServerListToolbar requires SERVER_LIST_GRID_FEATURES (DEV §4)`,
    ]);
  });

  it("flags server-paged DataGrid on a route page without list protocol", () => {
    const errors = checkListSource(route, "<DataGrid serverPagination={sp} />");
    expect(errors.some((e) => e.includes("missing list protocol"))).toBe(true);
  });

  it("forbids .catch(() => []) on primary data", () => {
    const errors = checkListSource(route, "load().catch(() => [])");
    expect(errors).toEqual([
      `${route}: .catch(() => []) on primary data is forbidden (N10, E1)`,
    ]);
  });

  it("forbids runtime @/lib/api imports in client modules (N3)", () => {
    const text = `"use client";\nimport { listThings } from "@/lib/api/things";`;
    expect(checkClientApiImport("components/x/Thing.tsx", text)).toEqual([
      "components/x/Thing.tsx: client module must not import runtime @/lib/api (N3)",
    ]);
  });

  it("allows type-only and @/lib/api/types imports in client modules", () => {
    const text = `"use client";\nimport type { Thing } from "@/lib/api/things";\nimport { PageInfo } from "@/lib/api/types";`;
    expect(checkClientApiImport("components/x/Thing.tsx", text)).toEqual([]);
  });

  it("skips tests and the DataGrid implementation", () => {
    const bad = grid("  features={LIST_GRID_FEATURES}\n  serverPagination={sp}");
    expect(checkListSource("features/widgets/__tests__/x.test.tsx", bad)).toEqual([]);
    expect(checkListSource("components/ui/data-grid/DataGrid.tsx", bad)).toEqual([]);
  });
});

describe("extractJsxOpeningTags", () => {
  it("handles nested braces, strings and arrow functions in attributes", () => {
    const tags = extractJsxOpeningTags(
      `<DataGrid a={x => x > 1} b=">" c={{ d: "}" }} serverPagination={sp} />\n<Other />`,
    );
    expect(tags.map((tag) => tag.name)).toEqual(["DataGrid", "Other"]);
    expect(tags[0].text).toContain("serverPagination");
    expect(tags[1].line).toBe(2);
  });
});
