import { describe, expect, it } from "vitest";
import {
  LINE_EVENT_TYPES,
  LINE_OPERATIONAL_STATUSES,
  LINE_SWITCH_MODES,
  lineEventTypeSchema,
  lineOperationalStatusSchema,
  lineSwitchModeSchema,
  listOperationsQuerySchema,
  parseListOperationsQuery,
  productionLineBoardRowSchema,
  safeParseListOperationsQuery,
  safeParseStartLineInput,
  safeParseSwitchLineInput,
  startLineInputSchema,
} from "@/features/operations/schemas";

const CONTRACT_SWITCH_MODES = ["IMMEDIATE", "AFTER_COUNT"] as const;
const UNDOCUMENTED_SWITCH_MODES = ["DELAYED", "AFTER_TIME", "NOW", "QUEUE"] as const;
const CONTRACT_OPERATIONAL_STATUSES = [
  "IDLE",
  "PAUSED",
  "RUNNING",
  "STOPPING",
  "FAULT",
] as const;
const UNDOCUMENTED_OPERATIONAL_STATUSES = [
  "ACTIVE",
  "OFFLINE",
  "MAINTENANCE",
  "CHANGEOVER",
] as const;
const CONTRACT_EVENT_TYPES = ["HEARTBEAT", "FAULT", "FAULT_CLEARED"] as const;
const UNDOCUMENTED_EVENT_TYPES = ["START", "STOP", "PING", "ERROR"] as const;

describe("operations switch mode schema", () => {
  it("locks documented POST .../operations/switch mode values", () => {
    expect(lineSwitchModeSchema.options).toEqual([...CONTRACT_SWITCH_MODES]);
    expect([...LINE_SWITCH_MODES]).toEqual([...CONTRACT_SWITCH_MODES]);
  });

  it.each(CONTRACT_SWITCH_MODES)("accepts documented mode %s", (mode) => {
    expect(lineSwitchModeSchema.parse(mode)).toBe(mode);
  });

  it.each(UNDOCUMENTED_SWITCH_MODES)("rejects undocumented mode %s", (mode) => {
    expect(lineSwitchModeSchema.safeParse(mode).success).toBe(false);
  });
});

describe("operations machine state and event schemas", () => {
  it("locks documented operational statuses used by the line console", () => {
    expect(lineOperationalStatusSchema.options).toEqual([
      ...CONTRACT_OPERATIONAL_STATUSES,
    ]);
    expect([...LINE_OPERATIONAL_STATUSES]).toEqual([
      ...CONTRACT_OPERATIONAL_STATUSES,
    ]);
  });

  it.each(UNDOCUMENTED_OPERATIONAL_STATUSES)(
    "rejects undocumented operational status %s",
    (status) => {
      expect(lineOperationalStatusSchema.safeParse(status).success).toBe(false);
    },
  );

  it("locks documented line event types", () => {
    expect(lineEventTypeSchema.options).toEqual([...CONTRACT_EVENT_TYPES]);
    expect([...LINE_EVENT_TYPES]).toEqual([...CONTRACT_EVENT_TYPES]);
  });

  it.each(UNDOCUMENTED_EVENT_TYPES)(
    "rejects undocumented event type %s",
    (eventType) => {
      expect(lineEventTypeSchema.safeParse(eventType).success).toBe(false);
    },
  );
});

describe("productionLineBoardRowSchema", () => {
  it("parses a documented board row", () => {
    expect(
      productionLineBoardRowSchema.parse({
        productionLineId: "line_1",
        nameEn: "Line A",
        operationalStatus: "IDLE",
        remainingPrintable: 12,
      }),
    ).toMatchObject({
      productionLineId: "line_1",
      operationalStatus: "IDLE",
    });
  });
});

describe("start and switch inputs", () => {
  const start = {
    productId: "prod_1",
    productVariantId: "var_1",
    stampBatchId: "batch_1",
    reason: "Start shift",
  };

  it("accepts documented start fields", () => {
    expect(startLineInputSchema.parse(start)).toMatchObject(start);
  });

  it("rejects start input missing reason", () => {
    const input = { ...start };
    delete (input as { reason?: string }).reason;
    expect(safeParseStartLineInput(input).success).toBe(false);
  });

  it("requires afterCount when switch mode is AFTER_COUNT", () => {
    expect(
      safeParseSwitchLineInput({
        ...start,
        mode: "AFTER_COUNT",
      }).success,
    ).toBe(false);
    expect(
      safeParseSwitchLineInput({
        ...start,
        mode: "AFTER_COUNT",
        afterCount: "100",
      }).success,
    ).toBe(true);
  });

  it("rejects undocumented switch mode", () => {
    expect(
      safeParseSwitchLineInput({
        ...start,
        mode: "DELAYED",
      }).success,
    ).toBe(false);
  });
});

describe("listOperationsQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListOperationsQuery({})).toEqual({
      organizationId: undefined,
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("accepts organizationId, page, and limit", () => {
    expect(
      listOperationsQuerySchema.parse({
        organizationId: "org_1",
        page: "2",
        limit: "50",
      }),
    ).toEqual({
      organizationId: "org_1",
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it("prefers limit when both limit and pageSize are sent", () => {
    expect(
      listOperationsQuerySchema.parse({ pageSize: 10, limit: 50 }),
    ).toMatchObject({ limit: 50, pageSize: 50 });
  });

  it("rejects page below 1 and limit above 100", () => {
    expect(safeParseListOperationsQuery({ page: 0 }).success).toBe(false);
    expect(safeParseListOperationsQuery({ limit: 101 }).success).toBe(false);
  });
});
