import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ORGANIZATION_LIST_STATUSES } from "@/features/organizations/organizations-list";
import { t } from "@/lib/i18n";

const ROOT = path.resolve(__dirname, "../../..");

const CONTRACT_ORGANIZATION_STATUSES = [
  "APPLICATION",
  "PENDING_VERIFICATION",
  "ACTIVE",
  "SUSPENDED",
  "CLOSED",
] as const;

const LIST_KPI_STATUSES = [
  "ACTIVE",
  "SUSPENDED",
  "PENDING_VERIFICATION",
] as const;

const STALE_ORGANIZATION_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "PENDING_KYC",
  "KYC_SUBMITTED",
  "KYC_VERIFIED",
  "PENDING_APPROVAL",
  "REJECTED",
  "REGISTERED",
  "PENDING",
  "VERIFIED",
] as const;

function readSource(relativePath: string) {
  return readFileSync(path.join(ROOT, relativePath), "utf8");
}

describe("organization detail and KPI contract", () => {
  it("locks list KPI status filters to documented GET /organizations statuses", () => {
    expect([...ORGANIZATION_LIST_STATUSES]).toEqual([
      ...CONTRACT_ORGANIZATION_STATUSES,
    ]);
    for (const status of LIST_KPI_STATUSES) {
      expect(ORGANIZATION_LIST_STATUSES).toContain(status);
    }
  });

  it("sends bounded page/limit KPI queries with documented statuses only", () => {
    const source = readSource("features/organizations/OrganizationsListPage.tsx");
    for (const status of LIST_KPI_STATUSES) {
      expect(source).toContain(`status: "${status}"`);
    }
    expect(source).toContain("page: 1");
    expect(source).toContain("pageSize: 1");
    expect(source).not.toMatch(/\+4 registered this month/i);
    expect(source).not.toMatch(/BGI Ethiopia/i);
    for (const status of STALE_ORGANIZATION_STATUSES) {
      expect(source).not.toContain(`status: "${status}"`);
    }
  });

  it("gates organization member detail on organization:read", () => {
    const source = readSource(
      "features/organizations/load-organization-member-detail.ts",
    );
    expect(source).toContain("canReadOrganization");
    expect(source).toContain("canManageOrganizationMembers");
    expect(source).toContain("listOrganizationMembers");
  });

  it("gates organization detail on organization:read and uses queryRecord", () => {
    const source = readSource("features/organizations/load-organization-detail.ts");
    expect(source).toContain('import "server-only"');
    expect(source).toContain("canReadOrganization");
    expect(source).toContain('kind: "forbidden"');
    expect(source).toContain("queryRecord");
    expect(source).toContain("getOrganization");
    expect(source).toContain("listOrganizationMembers");
    expect(source).toContain("listAssignableMemberRoles");
    expect(source).toContain("listFacilities");
    expect(source).toContain("listProducts");
    expect(source).toContain("listLicenseApplications");
    expect(source).toContain("listLicenses");
    expect(source).toContain("canUpdateOrganization");
    expect(source).toContain("canApproveOrganization");
  });

  it("keeps the organization detail route thin", () => {
    const source = readSource("app/(app)/organizations/[id]/page.tsx");
    expect(source).toContain("OrganizationDetailPage");
    expect(source).toContain("loadPageBootstrap");
    expect(source).not.toContain("getOrganization");
    expect(source).not.toContain("listFacilities");
  });

  it("exposes bilingual KPI labels and static captions", () => {
    expect(t("en", "orgs.kpiFacilitiesCaption")).toBe("Registered sites");
    expect(t("en", "orgs.kpiFromRegistry")).toBe(
      "From the organization registry",
    );
    expect(t("am", "orgs.kpiFacilitiesCaption")).toBe("የተመዘገቡ ቦታዎች");
    expect(t("am", "orgs.kpiFromRegistry")).toBe("ከድርጅት መዝገብ");
    expect(t("en", "orgs.kpiTotal")).toBe("Total organizations");
    expect(t("en", "orgs.kpiActive")).toBe("Active");
    expect(t("en", "orgs.kpiSuspended")).toBe("Suspended");
    expect(t("en", "orgs.kpiPendingVerification")).toBe("Pending verification");
  });
});
