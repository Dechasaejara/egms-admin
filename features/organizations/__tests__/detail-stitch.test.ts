import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(__dirname, "../../..");

function read(rel: string) {
  return readFileSync(resolve(root, rel), "utf8");
}

describe("Registry detail Stitch upgrade", () => {
  const pages = [
    "features/organizations/components/OrganizationDetailView.tsx",
    "features/organizations/components/OrganizationMemberDetailView.tsx",
    "features/facilities/components/FacilityDetailView.tsx",
    "features/facilities/FacilityProductionLinePage.tsx",
    "features/facilities/FacilityProductionRunPage.tsx",
    "features/catalog/ProductDetailPage.tsx",
    "features/catalog/ProductPackagingPage.tsx",
    "features/catalog/ProductVariantPage.tsx",
    "features/licenses/LicenseDetailPage.tsx",
    "features/licenses/LicenseApplicationDetailPage.tsx",
    "features/reference/CategoryDetailPage.tsx",
  ];

  it.each(pages)("%s uses upgraded detail primitives", (path) => {
    const source = read(path);
    expect(source).toContain("DetailBreadcrumbBar");
    expect(source).toContain("DetailHeroCard");
    expect(source).toContain("DetailOverviewSplit");
    expect(source).not.toContain("<PageHeader");
    const childOnly = path.includes("Packaging") || path.includes("Variant");
    if (!childOnly) {
      expect(source).toContain("DetailLifecyclePanel");
    }
  });

  it("keeps organization workflow actions on the detail view", () => {
    const source = read(
      "features/organizations/components/OrganizationDetailView.tsx",
    );
    for (const action of [
      "submitOrgAction",
      "approveOrgAction",
      "suspendOrgAction",
      "verifyKycAction",
    ]) {
      expect(source).toContain(action);
    }
  });

  it("keeps facility production-line DataGrid nested features", () => {
    const source = read("features/facilities/components/FacilityDetailView.tsx");
    expect(source).toContain("NESTED_GRID_FEATURES");
    expect(source).toContain("DetailTabTableCard");
    expect(source).toContain("facility-lines");
  });
});
