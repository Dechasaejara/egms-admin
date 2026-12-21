import { describe, expect, it } from "vitest";
import {
  UID_BATCH_STATUSES,
  generateUidBatchInputSchema,
  listUidBatchMarksQuerySchema,
  parseGenerateUidBatchInput,
  parseListUidBatchMarksQuery,
  safeParseGenerateUidBatchInput,
  safeParseListUidBatchMarksQuery,
  safeParseUidBatch,
  uidBatchSchema,
  uidBatchStatusSchema,
} from "@/features/uid-batches/schemas";

const CONTRACT_UID_BATCH_STATUSES = [
  "QUEUED",
  "RESERVED",
  "PLANNED",
  "GENERATED",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
] as const;

const UNDOCUMENTED_UID_BATCH_STATUSES = [
  "DRAFT",
  "ACTIVE",
  "PENDING",
  "ISSUED",
  "SIGNED",
  "READY",
] as const;

const documentedBatch = {
  id: "11111111-1111-4111-8111-111111111111",
  status: "GENERATED",
  stampBatchId: "22222222-2222-4222-8222-222222222222",
  serializationRuleId: "pol_1",
  quantity: 100,
  generatedCount: 100,
  marksReady: 100,
  queued: false,
  createdAt: "2026-01-01T00:00:00.000Z",
};

describe("UID batch status schema", () => {
  it("locks live generation-job status values", () => {
    expect([...UID_BATCH_STATUSES]).toEqual([...CONTRACT_UID_BATCH_STATUSES]);
    expect(uidBatchStatusSchema.options).toEqual([
      ...CONTRACT_UID_BATCH_STATUSES,
    ]);
  });

  it.each(CONTRACT_UID_BATCH_STATUSES)(
    "accepts documented status %s",
    (status) => {
      expect(uidBatchStatusSchema.parse(status)).toBe(status);
    },
  );

  it.each(UNDOCUMENTED_UID_BATCH_STATUSES)(
    "rejects undocumented status %s",
    (status) => {
      expect(uidBatchStatusSchema.safeParse(status).success).toBe(false);
    },
  );
});

describe("uidBatchSchema", () => {
  it("parses a documented UID batch payload", () => {
    expect(uidBatchSchema.parse(documentedBatch)).toMatchObject(documentedBatch);
  });

  it("allows omitted optional generation fields", () => {
    expect(
      uidBatchSchema.parse({
        id: "11111111-1111-4111-8111-111111111111",
      }),
    ).toMatchObject({
      id: "11111111-1111-4111-8111-111111111111",
    });
  });

  it("rejects a batch payload missing id", () => {
    expect(safeParseUidBatch({ status: "QUEUED" }).success).toBe(false);
  });
});

describe("generateUidBatchInputSchema", () => {
  it("accepts documented generate fields including max quantity", () => {
    expect(
      parseGenerateUidBatchInput({
        stampBatchId: "22222222-2222-4222-8222-222222222222",
        serializationRuleId: "pol_1",
        quantity: "max",
      }),
    ).toMatchObject({
      stampBatchId: "22222222-2222-4222-8222-222222222222",
      quantity: "max",
    });
    expect(
      generateUidBatchInputSchema.parse({
        stampBatchId: "22222222-2222-4222-8222-222222222222",
        quantity: 25,
      }),
    ).toMatchObject({ quantity: 25 });
  });

  it("rejects generate input missing stampBatchId", () => {
    expect(
      safeParseGenerateUidBatchInput({ quantity: 10 }).success,
    ).toBe(false);
  });

  it("rejects undocumented quantity values", () => {
    expect(
      safeParseGenerateUidBatchInput({
        stampBatchId: "22222222-2222-4222-8222-222222222222",
        quantity: "all",
      }).success,
    ).toBe(false);
  });
});

describe("listUidBatchMarksQuerySchema", () => {
  it("defaults page and limit for GET /admin/uid-batches/{id}/marks", () => {
    expect(parseListUidBatchMarksQuery({})).toEqual({
      page: 1,
      limit: 10,
      pageSize: 10,
    });
  });

  it("maps pageSize onto the gateway limit alias", () => {
    expect(
      listUidBatchMarksQuerySchema.parse({ page: "2", pageSize: "20" }),
    ).toEqual({
      page: 2,
      limit: 20,
      pageSize: 20,
    });
  });

  it("rejects a limit above 100", () => {
    expect(safeParseListUidBatchMarksQuery({ limit: 101 }).success).toBe(false);
  });
});

describe("UID batch list contract", () => {
  it("does not export a fabricated GET /admin/uid-batches list query", async () => {
    const schemas = await import("@/features/uid-batches/schemas");
    expect("listUidBatchesQuerySchema" in schemas).toBe(false);
    expect("UID_BATCH_LIST_STATUSES" in schemas).toBe(false);
  });
});
