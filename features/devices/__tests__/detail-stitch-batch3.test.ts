import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(__dirname, "../../..");

function read(rel: string) {
  return readFileSync(resolve(root, rel), "utf8");
}

describe("Batch 3 Factory / Compliance detail Stitch upgrade", () => {
  const fullPages = [
    "features/devices/DeviceDetailPage.tsx",
    "features/edge/EdgeDeviceDetailPage.tsx",
    "features/edge/EdgeGatewayDetailPage.tsx",
    "features/officer-devices/OfficerDeviceDetailPage.tsx",
    "features/operations/LineOperationsPage.tsx",
    "features/schedules/ScheduleWindowDetailPage.tsx",
    "features/compliance/AlertDetailPage.tsx",
    "features/compliance/CaseDetailPage.tsx",
  ];

  const overviewPages = [
    "features/compliance/ReportDetailPage.tsx",
    "features/compliance-rules/ComplianceRuleDetailPage.tsx",
    "features/verification/VerificationScanDetailPage.tsx",
  ];

  it.each(fullPages)("%s uses upgraded detail primitives", (path) => {
    const source = read(path);
    expect(source).toContain("DetailBreadcrumbBar");
    expect(source).toContain("DetailHeroCard");
    expect(source).toContain("DetailLifecyclePanel");
    expect(source).not.toContain("<PageHeader");
    expect(source).not.toContain("<LifecycleAside");
  });

  it.each(overviewPages)("%s uses Stitch hero shell", (path) => {
    const source = read(path);
    expect(source).toContain("DetailBreadcrumbBar");
    expect(source).toContain("DetailHeroCard");
    expect(source).not.toContain("<PageHeader");
    expect(source).not.toContain("<LifecycleAside");
  });

  it("keeps edge status-gated device and gateway actions", () => {
    const device = read("features/edge/EdgeDeviceDetailPage.tsx");
    expect(device).toContain("edgeDeviceActions");
    expect(device).toContain("deviceActions.suspend");
    expect(device).toContain("deviceActions.revoke");

    const gateway = read("features/edge/EdgeGatewayDetailPage.tsx");
    expect(gateway).toContain("edgeGatewayActions");
    expect(gateway).toContain("gatewayActions.suspend");
    expect(gateway).toContain("gatewayActions.activate");
  });

  it("keeps factory device lifecycle and printer controls", () => {
    const source = read("features/devices/DeviceDetailPage.tsx");
    expect(source).toContain("suspendDeviceAction");
    expect(source).toContain("revokeDeviceAction");
    expect(source).toContain("ReclassifyPrinterForm");
    expect(source).toContain("DeviceMonitorOverviewPanel");
  });

  it("keeps compliance alert and case workflows", () => {
    const alert = read("features/compliance/AlertDetailPage.tsx");
    expect(alert).toContain("acknowledgeComplianceAlertAction");
    expect(alert).toContain("escalateComplianceAlertAction");
    const casePage = read("features/compliance/CaseDetailPage.tsx");
    expect(casePage).toContain("AssignComplianceCaseForm");
    expect(casePage).toContain("ResolveComplianceCaseForm");
    expect(casePage).toContain("closeComplianceCaseAction");
  });

  it("StampLifecyclePanel no longer wraps LifecycleAside", () => {
    const source = read("features/stamps/components/StampLifecyclePanel.tsx");
    expect(source).not.toContain("LifecycleAside");
    expect(source).toContain("StampTransitionBulkForm");
  });
});
