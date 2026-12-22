import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { safeParseOrganizationMember } from "@/features/organizations/schemas";

const ROOT = path.resolve(__dirname, "../../..");

function readSource(relativePath: string) {
  return readFileSync(path.join(ROOT, relativePath), "utf8");
}

describe("organization member detail contract", () => {
  it("accepts documented membership shape", () => {
    const parsed = safeParseOrganizationMember({
      id: "mem_1",
      userId: "usr_1",
      roleCode: "org_admin", // pragma: allowlist secret
      status: "ACTIVE",
      user: { email: "a@example.com", firstName: "Ada" },
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects membership without id or userId", () => {
    expect(safeParseOrganizationMember({ userId: "usr_1" }).success).toBe(
      false,
    );
    expect(safeParseOrganizationMember({ id: "mem_1" }).success).toBe(false);
  });

  it("gates member detail on organization:read and manage permission for actions", () => {
    const load = readSource(
      "features/organizations/api.ts",
    );
    expect(load).toContain("canReadOrganization");
    expect(load).toContain('kind: "forbidden"');
    expect(load).toContain("canManageOrganizationMembers");

    const view = readSource(
      "features/organizations/components/OrganizationMemberDetailView.tsx",
    );
    expect(view).toContain("canManage");
    expect(view).toContain("activateMemberAction");
    expect(view).toContain("removeMemberAction");
  });

  it("keeps the app member route thin", () => {
    const page = readSource(
      "app/(app)/organizations/[id]/members/[memberId]/page.tsx",
    );
    expect(page).toContain("loadPageBootstrap");
    expect(page).toContain("OrganizationMemberDetailPage");
    expect(page).not.toContain("listOrganizationMembers");
  });
});
