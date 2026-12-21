import { describe, expect, it } from "vitest";
import {
  STAMP_RECONCILIATION_CLOSED_STATUS,
  STAMP_RECONCILIATION_STATUSES,
  STAMP_RECONCILIATION_VARIANCE_STATUS,
  acknowledgeReconciliationInputSchema,
  listStampReconciliationsQuerySchema,
  parseListStampReconciliationsQuery,
  resolveReconciliationInputSchema,
  safeParseAcknowledgeReconciliationInput,
  safeParseListStampReconciliationsQuery,
  safeParseResolveReconciliationInput,
  stampReconciliationSchema,
  stampReconciliationStatusSchema,
} from "@/features/stamp-reconciliations/schemas";
import { parseStampReconciliationsListUrlQuery } from "@/features/stamp-reconciliations/list-query";

const CONTRACT_RECONCILIATION_STATUSES = [
  "VARIANCE",
  "ACKNOWLEDGED",
  "CLOSED",
] as const;

const UNDOCUMENTED_RECONCILIATION_STATUSES = [
  "RESOLVED",
  "OPEN",
  "PENDING",
  "DRAFT",
  "MATCHED",
  "BALANCED",
] as const;

describe("stamp reconciliation status schema", () => {
  it("locks live list/detail status values", () => {
    expect(stampReconciliationStatusSchema.options).toEqual([
      ...CONTRACT_RECONCILIATION_STATUSES,
    ]);
    expect([...STAMP_RECONCILIATION_STATUSES]).toEqual([
      ...CONTRACT_RECONCILIATION_STATUSES,
    ]);
    expect(STAMP_RECONCILIATION_VARIANCE_STATUS).toBe("VARIANCE");
    expect(STAMP_RECONCILIATION_CLOSED_STATUS).toBe("CLOSED");
  });

  it.each(CONTRACT_RECONCILIATION_STATUSES)("accepts documented status %s", (status) => {
    expect(stampReconciliationStatusSchema.parse(status)).toBe(status);
  });

  it.each(UNDOCUMENTED_RECONCILIATION_STATUSES)(
    "rejects undocumented status %s",
    (status) => {
      expect(stampReconciliationStatusSchema.safeParse(status).success).toBe(false);
    },
  );
});

describe("stamp reconciliation list query", () => {
  it("defaults page + limit and aliases pageSize", () => {
    expect(parseListStampReconciliationsQuery({})).toEqual({
      organizationId: undefined,
      status: undefined,
      page: 1,
      limit: 20,
      pageSize: 20,
    });
    expect(
      parseListStampReconciliationsQuery({
        status: "variance",
        page: "3",
        pageSize: "50",
      }),
    ).toMatchObject({
      status: "VARIANCE",
      page: 3,
      limit: 50,
      pageSize: 50,
    });
  });

  it("rejects undocumented status and oversize limit", () => {
    expect(safeParseListStampReconciliationsQuery({ status: "OPEN" }).success).toBe(
      false,
    );
    expect(listStampReconciliationsQuerySchema.safeParse({ limit: 101 }).success).toBe(
      false,
    );
  });

  it("drops undocumented URL status", () => {
    expect(parseStampReconciliationsListUrlQuery({ status: "OPEN" }).status).toBeUndefined();
    expect(parseStampReconciliationsListUrlQuery({ status: "variance" }).status).toBe(
      "VARIANCE",
    );
  });
});

describe("stamp reconciliation records and review inputs", () => {
  it("parses documented snapshot fields", () => {
    expect(
      stampReconciliationSchema.parse({
        id: "rec_1",
        organizationId: "org_1",
        status: "VARIANCE",
        periodKey: "2026-12",
        declaredIssued: 10,
        variance: 2,
      }),
    ).toMatchObject({ id: "rec_1", periodKey: "2026-12" });
  });

  it("rejects a snapshot missing id", () => {
    expect(stampReconciliationSchema.safeParse({ status: "VARIANCE" }).success).toBe(
      false,
    );
  });

  it("allows optional acknowledge notes and requires resolve notes", () => {
    expect(acknowledgeReconciliationInputSchema.parse({})).toEqual({});
    expect(safeParseAcknowledgeReconciliationInput({ notes: "seen" }).success).toBe(true);
    expect(safeParseResolveReconciliationInput({}).success).toBe(false);
    expect(resolveReconciliationInputSchema.parse({ notes: "cleared" }).notes).toBe(
      "cleared",
    );
  });
});
