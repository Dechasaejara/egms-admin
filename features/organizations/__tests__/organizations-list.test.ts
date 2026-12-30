import { describe, expect, it } from "vitest";
import {
  ORGANIZATION_LIST_KYC_STATUSES,
  ORGANIZATION_LIST_STATUSES,
  organizationListColumns,
  organizationStatusFacetOptions,
  parseOrganizationListStatus,
  parseOrganizationsListUrlQuery,
} from "@/features/organizations/organizations-list";
import { statusLabel } from "@/lib/i18n";

/** Registration `status` values from egms-docs/02-organization-onboarding.md */
const CONTRACT_ORGANIZATION_STATUSES = [
  "APPLICATION",
  "PENDING_VERIFICATION",
  "ACTIVE",
  "SUSPENDED",
  "CLOSED",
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

describe("organization list status contract", () => {
  it("exposes only registration statuses documented for GET /organizations", () => {
    expect([...ORGANIZATION_LIST_STATUSES]).toEqual([
      ...CONTRACT_ORGANIZATION_STATUSES,
    ]);
  });

  it.each(CONTRACT_ORGANIZATION_STATUSES)(
    "accepts documented status %s",
    (status) => {
      expect(parseOrganizationListStatus(status)).toBe(status);
      expect(parseOrganizationListStatus(status.toLowerCase())).toBe(status);
      expect(parseOrganizationListStatus(`  ${status}  `)).toBe(status);
    },
  );

  it.each(STALE_ORGANIZATION_STATUSES)(
    "rejects undocumented or stale status %s",
    (status) => {
      expect(parseOrganizationListStatus(status)).toBeUndefined();
    },
  );

  it("rejects empty status values", () => {
    expect(parseOrganizationListStatus("")).toBeUndefined();
    expect(parseOrganizationListStatus("   ")).toBeUndefined();
    expect(parseOrganizationListStatus(undefined)).toBeUndefined();
    expect(parseOrganizationListStatus(null)).toBeUndefined();
  });
});

describe("parseOrganizationsListUrlQuery", () => {
  it("includes APPLICATION so a newly registered organization is not filtered out", () => {
    expect(parseOrganizationListStatus("APPLICATION")).toBe("APPLICATION");
    expect(parseOrganizationsListUrlQuery({}).status).toBeUndefined();
  });

  it("reads search, documented status, and pagination from the URL", () => {
    expect(
      parseOrganizationsListUrlQuery({
        q: "  acme  ",
        status: "pending_verification",
        page: "2",
        pageSize: "50",
      }),
    ).toEqual({
      search: "acme",
      status: "PENDING_VERIFICATION",
      page: 2,
      pageSize: 50,
    });
  });

  it("keeps search when status is absent", () => {
    expect(parseOrganizationsListUrlQuery({ q: " awash " })).toEqual({
      search: "awash",
      status: undefined,
      page: 1,
      pageSize: 20,
    });
  });

  it.each(CONTRACT_ORGANIZATION_STATUSES)(
    "forwards documented URL status %s",
    (status) => {
      expect(parseOrganizationsListUrlQuery({ status })).toMatchObject({
        status,
        page: 1,
        pageSize: 20,
      });
    },
  );

  it.each(["SUBMITTED", "DRAFT"])(
    "drops stale URL status %s so the gateway is not called with it",
    (status) => {
      expect(parseOrganizationsListUrlQuery({ status }).status).toBeUndefined();
    },
  );

  it("uses the first value when Next.js repeats a query key", () => {
    expect(
      parseOrganizationsListUrlQuery({
        q: ["tin-1", "tin-2"],
        status: ["ACTIVE", "SUBMITTED"],
        page: ["3", "9"],
        pageSize: ["10", "50"],
      }),
    ).toEqual({
      search: "tin-1",
      status: "ACTIVE",
      page: 3,
      pageSize: 10,
    });
  });

  it("falls back to page 1 and default page size for invalid pagination", () => {
    expect(
      parseOrganizationsListUrlQuery({
        page: "0",
        pageSize: "15",
      }),
    ).toMatchObject({
      page: 1,
      pageSize: 20,
    });
  });
});

describe("organizationStatusFacetOptions", () => {
  it("builds English facet options from documented registration statuses", () => {
    expect(organizationStatusFacetOptions("en").map((option) => option.value)).toEqual(
      [...CONTRACT_ORGANIZATION_STATUSES],
    );
  });

  it("lists each documented status once with a single human label", () => {
    const options = organizationStatusFacetOptions("en");
    expect(options).toHaveLength(CONTRACT_ORGANIZATION_STATUSES.length);
    expect(new Set(options.map((option) => option.value)).size).toBe(
      options.length,
    );
    expect(options.map((option) => option.label)).toEqual([
      "Application",
      "Pending verification",
      "Active",
      "Suspended",
      "Closed",
    ]);
    for (const option of options) {
      expect(option).toEqual({
        value: option.value,
        label: option.label,
      });
    }
  });
});

describe("organizationListColumns", () => {
  it("labels list columns to match GET /organizations row fields", () => {
    expect(organizationListColumns("en").map((column) => column.id)).toEqual([
      "name",
      "code",
      "tin",
      "type",
      "status",
      "kyc",
    ]);
    expect(organizationListColumns("en").map((column) => column.label)).toEqual([
      "Name",
      "Organization code",
      "TIN",
      "Type",
      "Status",
      "KYC",
    ]);
    expect(organizationListColumns("en").map((column) => column.label)).not.toContain(
      "Organizations",
    );
    const tin = organizationListColumns("en").find((column) => column.id === "tin");
    expect(tin?.minWidth).toBe("8.75rem");
    expect(tin?.width).toBe(tin?.minWidth);
  });

  it("keeps Amharic column labels aligned to the same field ids", () => {
    expect(organizationListColumns("am").map((column) => column.id)).toEqual(
      organizationListColumns("en").map((column) => column.id),
    );
    expect(organizationListColumns("am").map((column) => column.label)).toEqual([
      "ስም",
      "የድርጅት ኮድ",
      "ቲን",
      "አይነት",
      "ሁኔታ",
      "ኬዋይሲ",
    ]);
  });
});

describe("organization list KYC statuses", () => {
  it("locks documented kycStatus values and English labels", () => {
    expect([...ORGANIZATION_LIST_KYC_STATUSES]).toEqual([
      "NOT_STARTED",
      "PENDING",
      "VERIFIED",
      "REJECTED",
    ]);
    expect(
      ORGANIZATION_LIST_KYC_STATUSES.map((status) => statusLabel("en", status)),
    ).toEqual(["Not started", "Pending", "Verified", "Rejected"]);
  });
});
