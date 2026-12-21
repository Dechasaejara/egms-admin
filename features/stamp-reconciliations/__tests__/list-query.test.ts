import { describe, expect, it } from "vitest";
import {
  parseStampReconciliationsListUrlQuery,
  stampReconciliationStatusFacetOptions,
} from "@/features/stamp-reconciliations/list-query";

const CONTRACT_RECONCILIATION_STATUSES = [
  "VARIANCE",
  "ACKNOWLEDGED",
  "CLOSED",
  "RESOLVED",
] as const;

describe("stamp reconciliations list query", () => {
  it.each(CONTRACT_RECONCILIATION_STATUSES)(
    "accepts documented status %s",
    (status) => {
      expect(parseStampReconciliationsListUrlQuery({ status }).status).toBe(status);
      expect(
        parseStampReconciliationsListUrlQuery({ status: status.toLowerCase() }).status,
      ).toBe(status);
      expect(
        parseStampReconciliationsListUrlQuery({ status: ` ${status} ` }).status,
      ).toBe(status);
    },
  );

  it.each(["OPEN", "PENDING", "MATCHED", "APPROVED", "BOGUS"])(
    "rejects undocumented status %s",
    (status) => {
      expect(parseStampReconciliationsListUrlQuery({ status }).status).toBeUndefined();
    },
  );

  it("parses organizationId and pagination", () => {
    expect(
      parseStampReconciliationsListUrlQuery({
        organizationId: " org-3 ",
        status: "VARIANCE",
        page: "2",
        pageSize: "10",
      }),
    ).toEqual({
      organizationId: "org-3",
      status: "VARIANCE",
      page: 2,
      pageSize: 10,
    });
  });

  it("defaults to page 1, size 20 and no filters", () => {
    expect(parseStampReconciliationsListUrlQuery()).toEqual({
      organizationId: undefined,
      status: undefined,
      page: 1,
      pageSize: 20,
    });
  });

  it("strips blank organizationId and normalises pagination", () => {
    const query = parseStampReconciliationsListUrlQuery({
      organizationId: "  ",
      page: "0",
      pageSize: "9",
    });
    expect(query.organizationId).toBeUndefined();
    expect(query.page).toBe(1);
    expect(query.pageSize).toBe(20);
  });
});

describe("stampReconciliationStatusFacetOptions", () => {
  it("offers exactly the documented statuses", () => {
    expect(
      stampReconciliationStatusFacetOptions("en").map((option) => option.value),
    ).toEqual([...CONTRACT_RECONCILIATION_STATUSES]);
  });

  it.each(["OPEN", "PENDING", "MATCHED"])("does not offer %s", (status) => {
    expect(
      stampReconciliationStatusFacetOptions("en").map((option) => option.value),
    ).not.toContain(status);
  });
});
