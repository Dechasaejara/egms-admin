import { describe, expect, it } from "vitest";
import {
  parseStampBatchesListUrlQuery,
  stampBatchStatusFacetOptions,
  parseStampOrdersListUrlQuery,
} from "@/features/stamps/list-query";

const CONTRACT_ORDER_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "PAYMENT_VERIFIED",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
] as const;

const CONTRACT_BATCH_STATUSES = ["APPROVED", "ISSUED"] as const;

describe("stamp orders list query", () => {
  it.each(CONTRACT_ORDER_STATUSES)("accepts documented status %s", (status) => {
    expect(parseStampOrdersListUrlQuery({ status }).status).toBe(status);
    expect(parseStampOrdersListUrlQuery({ status: status.toLowerCase() }).status).toBe(
      status,
    );
  });

  it.each(["PENDING", "ISSUED", "CANCELED", "COMPLETED"])(
    "rejects undocumented status %s",
    (status) => {
      expect(parseStampOrdersListUrlQuery({ status }).status).toBeUndefined();
    },
  );

  it("parses organizationId and pagination", () => {
    expect(
      parseStampOrdersListUrlQuery({
        organizationId: " org-9 ",
        status: "APPROVED",
        page: "4",
        pageSize: "100",
      }),
    ).toEqual({
      organizationId: "org-9",
      status: "APPROVED",
      page: 4,
      pageSize: 100,
    });
  });

  it("defaults to page 1, size 20 and no status", () => {
    expect(parseStampOrdersListUrlQuery()).toEqual({
      organizationId: undefined,
      status: undefined,
      page: 1,
      pageSize: 20,
    });
  });

  it("normalises invalid pagination", () => {
    const query = parseStampOrdersListUrlQuery({ page: "-1", pageSize: "3" });
    expect(query.page).toBe(1);
    expect(query.pageSize).toBe(20);
  });
});

describe("stamp batches list query", () => {
  it.each(CONTRACT_BATCH_STATUSES)("accepts documented status %s", (status) => {
    expect(parseStampBatchesListUrlQuery({ status }).status).toBe(status);
    expect(parseStampBatchesListUrlQuery({ status: status.toLowerCase() }).status).toBe(
      status,
    );
  });

  it.each(["DRAFT", "SUBMITTED", "CANCELLED", "BOGUS"])(
    "falls back to APPROVED for non-batch status %s",
    (status) => {
      expect(parseStampBatchesListUrlQuery({ status }).status).toBe("APPROVED");
    },
  );

  it("defaults status to APPROVED with first page", () => {
    expect(parseStampBatchesListUrlQuery()).toEqual({
      organizationId: undefined,
      status: "APPROVED",
      page: 1,
      pageSize: 20,
    });
  });

  it("parses organizationId and pagination", () => {
    expect(
      parseStampBatchesListUrlQuery({
        organizationId: "org-1",
        status: "ISSUED",
        page: "2",
        pageSize: "10",
      }),
    ).toEqual({ organizationId: "org-1", status: "ISSUED", page: 2, pageSize: 10 });
  });
});

describe("stampBatchStatusFacetOptions", () => {
  it("offers exactly the documented batch statuses", () => {
    expect(stampBatchStatusFacetOptions("en").map((option) => option.value)).toEqual([
      ...CONTRACT_BATCH_STATUSES,
    ]);
  });

  it.each(["DRAFT", "SUBMITTED", "CANCELLED"])("does not offer %s", (status) => {
    expect(stampBatchStatusFacetOptions("en").map((option) => option.value)).not.toContain(
      status,
    );
  });
});
