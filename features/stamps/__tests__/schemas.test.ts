import { describe, expect, it } from "vitest";
import {
  STAMP_BATCH_LIST_DEFAULT_STATUS,
  STAMP_BATCH_LIST_STATUSES,
  STAMP_LIST_STATUSES,
  STAMP_ORDER_LIST_STATUSES,
  STAMP_RETURN_LIST_STATUSES,
  STAMP_TRANSITION_KINDS,
  UID_JOB_STATUSES,
  createStampOrderInputSchema,
  listStampBatchesQuerySchema,
  listStampOrdersQuerySchema,
  listStampsQuerySchema,
  parseDotCodeQuery,
  parseListStampBatchesQuery,
  parseListStampOrdersQuery,
  parseListStampReturnsQuery,
  parseListStampsQuery,
  safeParseCreateStampOrderInput,
  safeParseListStampBatchesQuery,
  safeParseListStampOrdersQuery,
  safeParseListStampReturnsQuery,
  safeParseListStampsQuery,
  stampBatchListStatusSchema,
  stampBatchSchema,
  stampListStatusSchema,
  stampOrderListStatusSchema,
  stampOrderSchema,
  stampReturnListStatusSchema,
  stampSchema,
  stampTransitionKindSchema,
  uidBatchSchema,
  uidJobStatusSchema,
} from "@/features/stamps/schemas";
import {
  parseDotCodeUrlQuery,
  parseStampBatchesListUrlQuery,
  parseStampOrdersListUrlQuery,
} from "@/features/stamps/list-query";
import { legalStampTransitions, stampOrderActions } from "@/features/workflows/workflow";

const CONTRACT_STAMP_ORDER_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "PAYMENT_VERIFIED",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
] as const;

const UNDOCUMENTED_STAMP_ORDER_STATUSES = [
  "PENDING",
  "ACTIVE",
  "ISSUED",
  "CLOSED",
  "OPEN",
] as const;

const CONTRACT_STAMP_STATUSES = [
  "ISSUED",
  "ALLOCATED",
  "DELIVERED",
  "AFFIXED",
  "ACTIVATED",
  "IN_MARKET",
  "QUARANTINED",
  "RECALLED",
  "SEIZED",
  "DESTROYED",
  "REVOKED",
  "CANCELLED",
  "PULLED",
] as const;

const UNDOCUMENTED_STAMP_STATUSES = [
  "DRAFT",
  "APPROVED",
  "ACTIVE",
  "PENDING",
] as const;

const CONTRACT_STAMP_BATCH_STATUSES = ["APPROVED", "ISSUED"] as const;
const UNDOCUMENTED_STAMP_BATCH_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "QUEUED",
  "FAILED",
] as const;

const CONTRACT_STAMP_RETURN_STATUSES = [
  "RETURN_REQUESTED",
  "RETURNED",
  "REJECTED",
  "CANCELLED",
] as const;

const UNDOCUMENTED_STAMP_RETURN_STATUSES = ["OPEN", "PENDING", "APPROVED"] as const;

const CONTRACT_TRANSITION_KINDS = [
  "allocate",
  "deliver",
  "affix",
  "activate",
  "in-market",
  "cancel",
  "quarantine",
  "release-quarantine",
  "recall",
  "seize",
  "destroy",
  "revoke",
] as const;

const UNDOCUMENTED_TRANSITION_KINDS = ["issue", "print", "return", "activateStamp"] as const;

const CONTRACT_UID_JOB_STATUSES = [
  "PLANNED",
  "QUEUED",
  "RESERVED",
  "GENERATED",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
] as const;

const UNDOCUMENTED_UID_JOB_STATUSES = ["DRAFT", "ACTIVE", "ISSUED", "PENDING"] as const;

describe("stamp order list status schema", () => {
  it("locks documented GET .../stamp-orders status values", () => {
    expect(stampOrderListStatusSchema.options).toEqual([
      ...CONTRACT_STAMP_ORDER_STATUSES,
    ]);
    expect([...STAMP_ORDER_LIST_STATUSES]).toEqual([...CONTRACT_STAMP_ORDER_STATUSES]);
  });

  it.each(CONTRACT_STAMP_ORDER_STATUSES)("accepts documented status %s", (status) => {
    expect(stampOrderListStatusSchema.parse(status)).toBe(status);
  });

  it.each(UNDOCUMENTED_STAMP_ORDER_STATUSES)(
    "rejects undocumented status %s",
    (status) => {
      expect(stampOrderListStatusSchema.safeParse(status).success).toBe(false);
    },
  );
});

describe("stamp inventory status schema", () => {
  it("locks documented GET .../stamps status values", () => {
    expect(stampListStatusSchema.options).toEqual([...CONTRACT_STAMP_STATUSES]);
    expect([...STAMP_LIST_STATUSES]).toEqual([...CONTRACT_STAMP_STATUSES]);
  });

  it.each(UNDOCUMENTED_STAMP_STATUSES)("rejects undocumented stamp status %s", (status) => {
    expect(stampListStatusSchema.safeParse(status).success).toBe(false);
  });
});

describe("stamp batch list status schema", () => {
  it("locks live /stamps/batches status values", () => {
    expect(stampBatchListStatusSchema.options).toEqual([
      ...CONTRACT_STAMP_BATCH_STATUSES,
    ]);
    expect([...STAMP_BATCH_LIST_STATUSES]).toEqual([...CONTRACT_STAMP_BATCH_STATUSES]);
    expect(STAMP_BATCH_LIST_DEFAULT_STATUS).toBe("APPROVED");
  });

  it.each(UNDOCUMENTED_STAMP_BATCH_STATUSES)(
    "rejects undocumented batch list status %s",
    (status) => {
      expect(stampBatchListStatusSchema.safeParse(status).success).toBe(false);
    },
  );
});

describe("stamp return list status schema", () => {
  it("locks documented GET .../stamp-returns status values", () => {
    expect(stampReturnListStatusSchema.options).toEqual([
      ...CONTRACT_STAMP_RETURN_STATUSES,
    ]);
    expect([...STAMP_RETURN_LIST_STATUSES]).toEqual([
      ...CONTRACT_STAMP_RETURN_STATUSES,
    ]);
  });

  it.each(UNDOCUMENTED_STAMP_RETURN_STATUSES)(
    "rejects undocumented return status %s",
    (status) => {
      expect(stampReturnListStatusSchema.safeParse(status).success).toBe(false);
    },
  );
});

describe("stamp transition and uid job schemas", () => {
  it("locks documented stamp transition kinds", () => {
    expect(stampTransitionKindSchema.options).toEqual([...CONTRACT_TRANSITION_KINDS]);
    expect([...STAMP_TRANSITION_KINDS]).toEqual([...CONTRACT_TRANSITION_KINDS]);
  });

  it.each(UNDOCUMENTED_TRANSITION_KINDS)(
    "rejects undocumented transition kind %s",
    (kind) => {
      expect(stampTransitionKindSchema.safeParse(kind).success).toBe(false);
    },
  );

  it("locks documented UID job statuses used by /stamps/jobs and dot-code", () => {
    expect(uidJobStatusSchema.options).toEqual([...CONTRACT_UID_JOB_STATUSES]);
    expect([...UID_JOB_STATUSES]).toEqual([...CONTRACT_UID_JOB_STATUSES]);
  });

  it.each(UNDOCUMENTED_UID_JOB_STATUSES)(
    "rejects undocumented UID job status %s",
    (status) => {
      expect(uidJobStatusSchema.safeParse(status).success).toBe(false);
    },
  );
});

describe("stamp list query schemas send page + limit", () => {
  it("defaults stamp order list pagination and aliases pageSize to limit", () => {
    expect(parseListStampOrdersQuery({})).toEqual({
      organizationId: undefined,
      status: undefined,
      page: 1,
      limit: 20,
      pageSize: 20,
    });
    expect(parseListStampOrdersQuery({ page: "2", pageSize: "50", limit: "10" })).toEqual({
      organizationId: undefined,
      status: undefined,
      page: 2,
      limit: 10,
      pageSize: 10,
    });
  });

  it("rejects undocumented stamp order list status", () => {
    expect(safeParseListStampOrdersQuery({ status: "PENDING" }).success).toBe(false);
    expect(listStampOrdersQuerySchema.safeParse({ status: "APPROVED" }).success).toBe(
      true,
    );
  });

  it("defaults stamp batch list status to APPROVED and rejects undocumented status", () => {
    expect(parseListStampBatchesQuery({})).toMatchObject({
      status: "APPROVED",
      page: 1,
      limit: 20,
      pageSize: 20,
    });
    expect(safeParseListStampBatchesQuery({ status: "QUEUED" }).success).toBe(false);
    expect(listStampBatchesQuerySchema.safeParse({ status: "ISSUED" }).success).toBe(
      true,
    );
  });

  it("rejects undocumented stamp and return list filters", () => {
    expect(safeParseListStampsQuery({ status: "DRAFT" }).success).toBe(false);
    expect(parseListStampsQuery({ status: "issued", pageSize: 10 })).toMatchObject({
      status: "ISSUED",
      page: 1,
      limit: 10,
      pageSize: 10,
    });
    expect(safeParseListStampReturnsQuery({ status: "OPEN" }).success).toBe(false);
    expect(parseListStampReturnsQuery({ status: "RETURN_REQUESTED" }).status).toBe(
      "RETURN_REQUESTED",
    );
    expect(listStampsQuerySchema.safeParse({ limit: 101 }).success).toBe(false);
  });
});

describe("stamp record schemas", () => {
  it("parses documented stamp order, batch, stamp, and uid job fields", () => {
    expect(
      stampOrderSchema.parse({
        id: "ord_1",
        organizationId: "org_1",
        status: "DRAFT",
        orderNumber: "SO-1",
      }),
    ).toMatchObject({ id: "ord_1", organizationId: "org_1" });
    expect(stampBatchSchema.parse({ id: "bat_1", status: "ISSUED" }).id).toBe("bat_1");
    expect(stampSchema.parse({ id: "stp_1", uid: "UID1" }).uid).toBe("UID1");
    expect(uidBatchSchema.parse({ id: "job_1", status: "QUEUED" }).status).toBe("QUEUED");
  });

  it("rejects stamp order records missing id or organizationId", () => {
    expect(stampOrderSchema.safeParse({ organizationId: "org_1" }).success).toBe(false);
    expect(stampOrderSchema.safeParse({ id: "ord_1" }).success).toBe(false);
  });
});

describe("create stamp order input", () => {
  const facilityOrder = {
    organizationId: "org_1",
    facilityId: "fac_1",
    items: [{ productId: "prd_1", markingTypeId: "mk_1", requestedQty: 10 }],
  };

  it("accepts a facility-scoped order", () => {
    expect(createStampOrderInputSchema.parse(facilityOrder)).toMatchObject(facilityOrder);
  });

  it("rejects an order with both facility and port, or neither", () => {
    expect(
      safeParseCreateStampOrderInput({
        ...facilityOrder,
        portId: "port_1",
      }).success,
    ).toBe(false);
    expect(
      safeParseCreateStampOrderInput({
        organizationId: "org_1",
        items: facilityOrder.items,
      }).success,
    ).toBe(false);
  });
});

describe("stamp list URL parsers", () => {
  it("drops undocumented order and batch statuses from the URL", () => {
    expect(parseStampOrdersListUrlQuery({ status: "PENDING" }).status).toBeUndefined();
    expect(parseStampOrdersListUrlQuery({ status: "approved" }).status).toBe("APPROVED");
    expect(parseStampBatchesListUrlQuery({ status: "QUEUED" }).status).toBe("APPROVED");
    expect(parseStampBatchesListUrlQuery({ status: "issued" }).status).toBe("ISSUED");
  });

  it("parses dot-code query fields", () => {
    expect(parseDotCodeQuery({ stamp: " UID1 ", job: "job_1", markPage: "2" })).toEqual({
      stamp: "UID1",
      job: "job_1",
      markPage: 2,
    });
    expect(parseDotCodeUrlQuery({ markPage: "0" }).markPage).toBe(1);
  });
});

describe("stamp workflow contract", () => {
  it("lets DRAFT submit or cancel", () => {
    expect(stampOrderActions("DRAFT").submit).toBe(true);
    expect(stampOrderActions("DRAFT").cancel).toBe(true);
    expect(stampOrderActions("DRAFT").approve).toBe(false);
  });

  it("lets SUBMITTED review, approve, reject, or cancel", () => {
    const actions = stampOrderActions("SUBMITTED");
    expect(actions.review).toBe(true);
    expect(actions.approve).toBe(true);
    expect(actions.reject).toBe(true);
    expect(actions.cancel).toBe(true);
  });

  it("does not unlock order actions for undocumented statuses", () => {
    const actions = stampOrderActions("ACTIVE");
    expect(actions.submit).toBe(false);
    expect(actions.review).toBe(false);
    expect(actions.approve).toBe(false);
  });

  it("exposes documented lifecycle transitions and none for PULLED", () => {
    expect(legalStampTransitions("ISSUED")).toEqual(
      expect.arrayContaining(["allocate", "cancel", "destroy", "revoke"]),
    );
    expect(legalStampTransitions("PULLED")).toEqual([]);
    expect(legalStampTransitions("UNKNOWN")).toEqual([]);
  });
});
