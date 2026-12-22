import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(__dirname, "../../..");

function read(rel: string) {
  return readFileSync(resolve(root, rel), "utf8");
}

describe("Batch 2 Supply Chain detail Stitch upgrade", () => {
  const fullPages = [
    "features/stamps/components/StampOrderHub.tsx",
    "features/stamps/components/StampOrderBatchDetail.tsx",
    "features/stamps/components/StampJobDetail.tsx",
    "features/uid-batches/UidBatchDetailPage.tsx",
    "features/inventory/InventoryDetailPage.tsx",
    "features/distribution/DistributionDetailPage.tsx",
    "features/payments/PaymentDetailPage.tsx",
    "features/shipments/ShipmentLoadDetailPage.tsx",
    "features/shipments/TraceEntityDetailPage.tsx",
    "features/stamp-reconciliations/StampReconciliationDetailPage.tsx",
  ];

  const heroOnlyPages = [
    "features/uid-policies/UidPolicyDetailPage.tsx",
    "features/uid-policies/UidPolicyComponentPage.tsx",
  ];

  it.each(fullPages)("%s uses upgraded detail primitives", (path) => {
    const source = read(path);
    expect(source).toContain("DetailBreadcrumbBar");
    expect(source).toContain("DetailHeroCard");
    expect(source).toContain("DetailOverviewSplit");
    expect(source).toContain("DetailLifecyclePanel");
    expect(source).not.toContain("<PageHeader");
    expect(source).not.toContain("<LifecycleAside");
  });

  it.each(heroOnlyPages)("%s uses Stitch hero shell", (path) => {
    const source = read(path);
    expect(source).toContain("DetailBreadcrumbBar");
    expect(source).toContain("DetailHeroCard");
    expect(source).not.toContain("<PageHeader");
  });

  it("keeps stamp hierarchy rail on order/batch/job hubs", () => {
    for (const path of [
      "features/stamps/components/StampOrderHub.tsx",
      "features/stamps/components/StampOrderBatchDetail.tsx",
      "features/stamps/components/StampJobDetail.tsx",
    ]) {
      expect(read(path)).toContain("StampHierarchyRail");
    }
  });

  it("keeps stamp order workflow actions in the lifecycle panel", () => {
    const source = read("features/stamps/components/StampOrderHub.tsx");
    for (const action of [
      "submitStampOrderAction",
      "approveStampOrderAction",
      "rejectStampOrderAction",
      "cancelStampOrderAction",
      "reviewStampOrderAction",
    ]) {
      expect(source).toContain(action);
    }
  });

  it("keeps UID policy wizard under the Stitch hero", () => {
    const source = read("features/uid-policies/UidPolicyDetailPage.tsx");
    expect(source).toContain("<DetailHeroCard");
    expect(source).toContain("<UidPolicyWizard");
    expect(source.indexOf("<DetailHeroCard")).toBeLessThan(
      source.indexOf("<UidPolicyWizard"),
    );
  });

  it("keeps inventory stamp lifecycle and return panels", () => {
    const source = read("features/inventory/InventoryDetailPage.tsx");
    expect(source).toContain("StampLifecyclePanel");
    expect(source).toContain("StampPulledNotice");
    expect(source).toContain("DetailTabTableCard");
    expect(source).toContain("DetailLifecyclePanel");
  });

  it("StampLifecyclePanel renders actions without LifecycleAside chrome", () => {
    const source = read("features/stamps/components/StampLifecyclePanel.tsx");
    expect(source).not.toContain("LifecycleAside");
    expect(source).toContain("StampTransitionBulkForm");
  });


  it("keeps payment and reconciliation mutation actions", () => {
    const payment = read("features/payments/PaymentDetailPage.tsx");
    expect(payment).toContain("MarkPaymentPaidForm");
    const recon = read(
      "features/stamp-reconciliations/StampReconciliationDetailPage.tsx",
    );
    expect(recon).toContain("acknowledgeReconciliationAction");
    expect(recon).toContain("resolveReconciliationAction");
  });
});


