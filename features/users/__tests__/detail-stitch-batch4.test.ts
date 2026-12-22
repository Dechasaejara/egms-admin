import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(__dirname, "../../..");

function read(rel: string) {
  return readFileSync(resolve(root, rel), "utf8");
}

function walkPages(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walkPages(full, out);
    else if (name === "page.tsx" && full.includes("[")) out.push(full);
  }
  return out;
}

const BATCH4_PAGES = [
  "features/reference/ReferenceDetailPage.tsx",
  "features/excise-tariffs/ExciseTariffDetailPage.tsx",
  "features/users/components/UserDetailView.tsx",
  "features/users/UserRolePage.tsx",
  "features/users/UserSessionPage.tsx",
  "features/roles/components/RoleDetailView.tsx",
  "features/roles/RolePermissionPage.tsx",
  "features/system-config/SystemConfigDetailPage.tsx",
  "features/system-config/SystemConfigRevisionPage.tsx",
  "features/feature-flags/FeatureFlagDetailPage.tsx",
  "features/integrations/IntegrationDetailPage.tsx",
  "features/broadcasts/BroadcastDetailPage.tsx",
  "features/reports/ReportJobDetailPage.tsx",
] as const;

describe("Batch 4 Identity / System detail Stitch upgrade", () => {
  it.each(BATCH4_PAGES)("%s uses upgraded detail primitives", (path) => {
    const source = read(path);
    expect(source).toContain("DetailBreadcrumbBar");
    expect(source).toContain("DetailHeroCard");
    expect(source).not.toContain("<PageHeader");
  });

  it("keeps user and role workflow surfaces", () => {
    const user = read("features/users/components/UserDetailView.tsx");
    expect(user).toMatch(/DetailLifecyclePanel|DetailOverviewSplit/);
    const role = read("features/roles/components/RoleDetailView.tsx");
    expect(role).toContain("DetailBreadcrumbBar");
    expect(read("features/users/UserSessionPage.tsx")).toContain("DetailHeroCard");
    expect(read("features/roles/RolePermissionPage.tsx")).toContain("DetailHeroCard");
  });
});

describe("100% detail-route Stitch coverage audit", () => {
  const redirects = [
    "categories/[id]/page.tsx",
    "schedules/changeover/[id]/page.tsx",
    "stamps/[id]/page.tsx",
    "stamps/[id]/batches/[batchId]/page.tsx",
    "stamps/[id]/items/[itemId]/page.tsx",
    "stamps/[id]/items/[itemId]/batches/[batchId]/page.tsx",
  ];

  const listOnly = ["reference/[resource]/page.tsx"];

  const featureUiByRouteHint: Array<{ match: RegExp; ui: string }> = [
    { match: /broadcasts\/\[id\]/, ui: "features/broadcasts/BroadcastDetailPage.tsx" },
    { match: /catalog\/\[id\]\/packaging/, ui: "features/catalog/ProductPackagingPage.tsx" },
    { match: /catalog\/\[id\]\/variants/, ui: "features/catalog/ProductVariantPage.tsx" },
    { match: /catalog\/\[id\]\/page/, ui: "features/catalog/ProductDetailPage.tsx" },
    { match: /compliance\/alerts/, ui: "features/compliance/AlertDetailPage.tsx" },
    { match: /compliance\/cases/, ui: "features/compliance/CaseDetailPage.tsx" },
    { match: /compliance\/reports/, ui: "features/compliance/ReportDetailPage.tsx" },
    { match: /compliance-rules/, ui: "features/compliance-rules/ComplianceRuleDetailPage.tsx" },
    { match: /devices\/\[id\]/, ui: "features/devices/DeviceDetailPage.tsx" },
    { match: /distribution\/\[id\]/, ui: "features/distribution/DistributionDetailPage.tsx" },
    { match: /edge\/devices/, ui: "features/edge/EdgeDeviceDetailPage.tsx" },
    { match: /edge\/gateways/, ui: "features/edge/EdgeGatewayDetailPage.tsx" },
    { match: /excise-tariffs/, ui: "features/excise-tariffs/ExciseTariffDetailPage.tsx" },
    {
      match: /facilities\/\[id\]\/production-lines\/\[lineId\]\/runs/,
      ui: "features/facilities/FacilityProductionRunPage.tsx",
    },
    {
      match: /facilities\/\[id\]\/production-lines\/\[lineId\]\/page/,
      ui: "features/facilities/FacilityProductionLinePage.tsx",
    },
    {
      match: /facilities\/\[id\]\/page/,
      ui: "features/facilities/components/FacilityDetailView.tsx",
    },
    { match: /feature-flags/, ui: "features/feature-flags/FeatureFlagDetailPage.tsx" },
    { match: /integrations\/\[id\]/, ui: "features/integrations/IntegrationDetailPage.tsx" },
    { match: /inventory\/\[id\]/, ui: "features/inventory/InventoryDetailPage.tsx" },
    {
      match: /licenses\/applications/,
      ui: "features/licenses/LicenseApplicationDetailPage.tsx",
    },
    { match: /licenses\/\[id\]/, ui: "features/licenses/LicenseDetailPage.tsx" },
    { match: /officer-devices/, ui: "features/officer-devices/OfficerDeviceDetailPage.tsx" },
    { match: /operations\/\[lineId\]/, ui: "features/operations/LineOperationsPage.tsx" },
    {
      match: /organizations\/\[id\]\/members/,
      ui: "features/organizations/components/OrganizationMemberDetailView.tsx",
    },
    {
      match: /organizations\/\[id\]\/page/,
      ui: "features/organizations/components/OrganizationDetailView.tsx",
    },
    { match: /payments\/\[id\]/, ui: "features/payments/PaymentDetailPage.tsx" },
    {
      match: /reference\/categories/,
      ui: "features/reference/CategoryDetailPage.tsx",
    },
    {
      match: /reference\/\[resource\]\/\[id\]/,
      ui: "features/reference/ReferenceDetailPage.tsx",
    },
    { match: /reports\/jobs/, ui: "features/reports/ReportJobDetailPage.tsx" },
    {
      match: /roles\/\[id\]\/permissions/,
      ui: "features/roles/RolePermissionPage.tsx",
    },
    { match: /roles\/\[id\]\/page/, ui: "features/roles/components/RoleDetailView.tsx" },
    { match: /schedules\/(cip|maintenance)/, ui: "features/schedules/ScheduleWindowDetailPage.tsx" },
    { match: /shipments\/entities/, ui: "features/shipments/TraceEntityDetailPage.tsx" },
    { match: /shipments\/loads/, ui: "features/shipments/ShipmentLoadDetailPage.tsx" },
    {
      match: /stamp-reconciliations/,
      ui: "features/stamp-reconciliations/StampReconciliationDetailPage.tsx",
    },
    {
      match: /stamps\/batches\/\[batchId\]/,
      ui: "features/stamps/components/StampOrderBatchDetail.tsx",
    },
    { match: /stamps\/jobs/, ui: "features/stamps/components/StampJobDetail.tsx" },
    { match: /stamps\/orders/, ui: "features/stamps/components/StampOrderHub.tsx" },
    {
      match: /system-config\/\[key\]\/revisions/,
      ui: "features/system-config/SystemConfigRevisionPage.tsx",
    },
    {
      match: /system-config\/\[key\]\/page/,
      ui: "features/system-config/SystemConfigDetailPage.tsx",
    },
    { match: /uid-batches/, ui: "features/uid-batches/UidBatchDetailPage.tsx" },
    {
      match: /uid-policies\/\[id\]\/components/,
      ui: "features/uid-policies/UidPolicyComponentPage.tsx",
    },
    { match: /uid-policies\/\[id\]\/page/, ui: "features/uid-policies/UidPolicyDetailPage.tsx" },
    {
      match: /users\/\[id\]\/roles/,
      ui: "features/users/UserRolePage.tsx",
    },
    {
      match: /users\/\[id\]\/sessions/,
      ui: "features/users/UserSessionPage.tsx",
    },
    {
      match: /users\/\[id\]\/page/,
      ui: "features/users/components/UserDetailView.tsx",
    },
    {
      match: /verification\/analytics\/scans/,
      ui: "features/verification/VerificationScanDetailPage.tsx",
    },
  ];

  it("every real dynamic detail route resolves to a Stitch-upgraded UI module", () => {
    const appRoot = resolve(root, "app/(app)");
    const pages = walkPages(appRoot).map((p) => p.slice(appRoot.length + 1));

    const detailPages = pages.filter((rel) => {
      if (redirects.some((r) => rel.endsWith(r) || rel === r)) return false;
      if (listOnly.some((r) => rel.endsWith(r) || rel === r)) return false;
      return true;
    });

    expect(detailPages.length).toBeGreaterThan(40);

    const missing: string[] = [];
    for (const rel of detailPages) {
      const hint = featureUiByRouteHint.find((row) => row.match.test(rel));
      if (!hint) {
        missing.push(`${rel} (no UI mapping)`);
        continue;
      }
      const source = read(hint.ui);
      if (!source.includes("DetailBreadcrumbBar") || !source.includes("DetailHeroCard")) {
        missing.push(`${rel} → ${hint.ui}`);
      }
    }

    expect(missing).toEqual([]);
  });
});
