import { beforeEach, describe, expect, it, vi } from "vitest";

const apiRequest = vi.hoisted(() => vi.fn());

vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  cache: <T>(fn: T) => fn,
}));

vi.mock("@/lib/api/client", () => ({
  apiRequest,
  apiList: vi.fn(),
  apiListAll: vi.fn(),
  apiPage: vi.fn(),
  asReasonBody: (reason?: string | null) => {
    const trimmed = reason?.trim();
    return trimmed ? { reason: trimmed } : undefined;
  },
}));

import * as facilities from "@/lib/api/facilities";
import * as licenses from "@/features/licenses/api";
import * as organizations from "@/lib/api/organizations";
import * as productionLines from "@/lib/api/production-lines";
import * as productionRuns from "@/lib/api/production-runs";
import * as products from "@/lib/api/products";
import * as stamps from "@/lib/api/stamps";
import {
  ORGANIZATION_MEMBER_STATUSES,
  RECORD_STATUSES,
  STAMP_RETURN_REASON_CODES,
} from "@/lib/api/types";
import { PRODUCT_LIST_STATUSES } from "@/features/catalog/schemas";
import { STAMP_RECONCILIATION_STATUSES } from "@/features/stamp-reconciliations/schemas";
import { STAMP_TRANSITION_KINDS } from "@/features/stamps/schemas";
import { FIELD_OFFICER_LIST_STATUSES } from "@/features/field-officers/field-officers-list-query";
import { DISTRIBUTION_PARTNER_STATUSES } from "@/features/distribution/schemas";
import { BROADCAST_STATUSES } from "@/features/broadcasts/schemas";
import { FEATURE_FLAG_STATUSES } from "@/lib/api/types";
import { OFFICER_DEVICE_TRUST_STATUSES } from "@/features/officer-devices/officer-devices-list";
import {
  SUSPICIOUS_REPORT_STATUSES,
  edgeDeviceActions,
  edgeGatewayActions,
  legalStampTransitions,
  productActions,
  stampOrderActions,
} from "@/features/workflows/workflow";

/**
 * Expected values below are copied from the live OpenAPI document
 * (EGMS Backend API 1.0) and are intentionally independent of the
 * implementation constants.
 */
const OPENAPI_RECORD_STATUS = ["ACTIVE", "INACTIVE", "SUSPENDED", "ARCHIVED", "DELETED"];
const OPENAPI_FIELD_OFFICER_STATUS = ["ACTIVE", "ON_LEAVE", "SUSPENDED", "DEACTIVATED"];
const OPENAPI_PARTNER_STATUS = ["ACTIVE", "SUSPENDED", "ARCHIVED"];
const OPENAPI_MEMBER_STATUS = ["ACTIVE", "SUSPENDED"];
const OPENAPI_VARIANT_STATUS = [
  "DRAFT",
  "PENDING_APPROVAL",
  "ACTIVE",
  "SUSPENDED",
  "DISCONTINUED",
  "REJECTED",
];
const OPENAPI_SUSPICIOUS_REPORT_STATUS = [
  "RECEIVED",
  "TRIAGED",
  "LINKED_TO_CASE",
  "RESOLVED",
  "DISMISSED",
];
const OPENAPI_FEATURE_FLAG_STATUS = ["ENABLED", "DISABLED", "ROLLOUT"];
const OPENAPI_TRUST_STATUS = ["UNKNOWN", "TRUSTED", "REVOKED"];
const OPENAPI_RETURN_REASON_CODES = [
  "UNUSED_SURPLUS",
  "DAMAGED_UNUSED",
  "PRINTING_DEFECT",
  "EXPIRED_UNUSED",
  "MISALIGNED",
  "WRONG_PRODUCT",
  "PRODUCT_DAMAGED",
  "PRODUCT_DESTROYED",
  "QUALITY_REJECT",
  "RECALL_UNSOLD",
];
const OPENAPI_STAMP_TRANSITION_ENDPOINTS = [
  "activate",
  "affix",
  "allocate",
  "cancel",
  "deliver",
  "destroy",
  "in-market",
  "quarantine",
  "recall",
  "release-quarantine",
  "revoke",
  "seize",
];

describe("OpenAPI status enums", () => {
  it("locks the shared record status enum (CreateZoneDto, SetStatusDto, ...)", () => {
    expect([...RECORD_STATUSES]).toEqual(OPENAPI_RECORD_STATUS);
  });

  it("locks field officer, partner, member and feature flag enums", () => {
    expect([...FIELD_OFFICER_LIST_STATUSES]).toEqual(OPENAPI_FIELD_OFFICER_STATUS);
    expect([...DISTRIBUTION_PARTNER_STATUSES]).toEqual(OPENAPI_PARTNER_STATUS);
    expect([...ORGANIZATION_MEMBER_STATUSES]).toEqual(OPENAPI_MEMBER_STATUS);
    expect([...FEATURE_FLAG_STATUSES]).toEqual(OPENAPI_FEATURE_FLAG_STATUS);
    expect([...OFFICER_DEVICE_TRUST_STATUSES]).toEqual(OPENAPI_TRUST_STATUS);
  });

  it("locks product statuses to the variant lifecycle enum", () => {
    expect([...PRODUCT_LIST_STATUSES]).toEqual(OPENAPI_VARIANT_STATUS);
  });

  it("locks suspicious report update statuses (UpdateSuspiciousReportDto)", () => {
    expect([...SUSPICIOUS_REPORT_STATUSES]).toEqual(OPENAPI_SUSPICIOUS_REPORT_STATUS);
  });

  it("locks stamp return reason codes (CreateStampReturnDto)", () => {
    expect([...STAMP_RETURN_REASON_CODES]).toEqual(OPENAPI_RETURN_REASON_CODES);
  });

  it("keeps broadcast lifecycle consistent with publish/end/cancel descriptions", () => {
    expect([...BROADCAST_STATUSES]).toEqual([
      "DRAFT",
      "SCHEDULED",
      "ACTIVE",
      "ENDED",
      "CANCELLED",
    ]);
  });

  it("closes a reconciliation on resolve (no RESOLVED status)", () => {
    expect([...STAMP_RECONCILIATION_STATUSES]).toEqual([
      "VARIANCE",
      "ACKNOWLEDGED",
      "CLOSED",
    ]);
  });

  it("exposes exactly the 12 documented POST /stamps/* transitions", () => {
    expect([...STAMP_TRANSITION_KINDS].sort()).toEqual(
      [...OPENAPI_STAMP_TRANSITION_ENDPOINTS].sort(),
    );
  });
});

describe("OpenAPI transition request shapes", () => {
  beforeEach(() => {
    apiRequest.mockReset();
    apiRequest.mockResolvedValue({});
  });

  function lastCall() {
    const [path, options] = apiRequest.mock.calls.at(-1) as [
      string,
      { method?: string; body?: unknown },
    ];
    return { path, method: options.method, body: options.body };
  }

  const bodyless: Array<[string, string, () => Promise<unknown>]> = [
    ["POST", "/organizations/o1/suspend", () => organizations.suspendOrganization("t", "o1")],
    ["POST", "/organizations/o1/close", () => organizations.closeOrganization("t", "o1")],
    ["POST", "/facilities/f1/suspend", () => facilities.suspendFacility("t", "f1")],
    ["POST", "/facilities/f1/close", () => facilities.closeFacility("t", "f1")],
    ["POST", "/production-lines/l1/suspend", () => productionLines.suspendProductionLine("t", "l1")],
    ["POST", "/production-lines/l1/decommission", () => productionLines.decommissionProductionLine("t", "l1")],
    ["POST", "/production-runs/r1/pause", () => productionRuns.pauseProductionRun("t", "r1")],
    ["POST", "/production-runs/r1/cancel", () => productionRuns.cancelProductionRun("t", "r1")],
    ["POST", "/products/p1/approve", () => products.approveProduct("t", "p1")],
    ["POST", "/products/p1/reject", () => products.rejectProduct("t", "p1")],
    ["POST", "/products/p1/suspend", () => products.suspendProduct("t", "p1")],
    ["POST", "/license-applications/a1/review", () => licenses.reviewLicenseApplication("t", "a1")],
    ["POST", "/license-applications/a1/approve", () => licenses.approveLicenseApplication("t", "a1")],
    ["POST", "/license-applications/a1/withdraw", () => licenses.withdrawLicenseApplication("t", "a1")],
    ["POST", "/stamp-orders/s1/cancel", () => stamps.cancelStampOrder("t", "s1")],
    ["POST", "/stamp-orders/s1/review", () => stamps.reviewStampOrder("t", "s1")],
    ["POST", "/stamp-orders/s1/approve", () => stamps.approveStampOrder("t", "s1")],
    ["POST", "/stamp-returns/r1/cancel", () => stamps.cancelStampReturn("t", "r1")],
    ["POST", "/stamp-returns/r1/approve", () => stamps.approveStampReturn("t", "r1")],
    ["POST", "/stamp-returns/r1/receive", () => stamps.receiveStampReturn("t", "r1")],
    ["POST", "/stamp-returns/r1/verify", () => stamps.verifyStampReturn("t", "r1")],
  ];

  it.each(bodyless)(
    "%s %s sends no request body (operation has no requestBody in OpenAPI)",
    async (method, path, call) => {
      await call();
      expect(lastCall()).toEqual({ path, method, body: undefined });
    },
  );

  it("sends ReviewLicenseDto { reason } on reject, suspend and revoke", async () => {
    await licenses.rejectLicenseApplication("t", "a1", "  incomplete ");
    expect(lastCall()).toEqual({
      path: "/license-applications/a1/reject",
      method: "POST",
      body: { reason: "incomplete" },
    });
    await licenses.suspendLicense("t", "l1", "audit");
    expect(lastCall().body).toEqual({ reason: "audit" });
    await licenses.revokeLicense("t", "l1", "fraud");
    expect(lastCall().body).toEqual({ reason: "fraud" });
  });

  it("sends ReviewStampOrderDto { reason } on stamp order reject", async () => {
    await stamps.rejectStampOrder("t", "s1", "bad quantity");
    expect(lastCall()).toEqual({
      path: "/stamp-orders/s1/reject",
      method: "POST",
      body: { reason: "bad quantity" },
    });
  });

  it("sends the required RejectStampReturnDto { reason } on return reject", async () => {
    await stamps.rejectStampReturn("t", "r1", " damaged ");
    expect(lastCall()).toEqual({
      path: "/stamp-returns/r1/reject",
      method: "POST",
      body: { reason: "damaged" },
    });
  });

  it("sends StampTransitionDto { stampIds, reason? } to every stamp endpoint", async () => {
    const calls: Array<[string, (t: string, ids: string[], r?: string) => Promise<unknown>]> = [
      ["allocate", stamps.allocateStamps],
      ["deliver", stamps.deliverStamps],
      ["affix", stamps.affixStamps],
      ["activate", stamps.activateStamps],
      ["in-market", stamps.markStampsInMarket],
      ["destroy", stamps.destroyStamps],
      ["revoke", stamps.revokeStamps],
      ["cancel", stamps.cancelStamps],
      ["quarantine", stamps.quarantineStamps],
      ["release-quarantine", stamps.releaseQuarantineStamps],
      ["recall", stamps.recallStamps],
      ["seize", stamps.seizeStamps],
    ];
    for (const [kind, fn] of calls) {
      await fn("t", ["s1", "s2"], "why");
      expect(lastCall()).toEqual({
        path: `/stamps/${kind}`,
        method: "POST",
        body: { stampIds: ["s1", "s2"], reason: "why" },
      });
    }
    expect(calls.map(([kind]) => kind).sort()).toEqual(
      [...OPENAPI_STAMP_TRANSITION_ENDPOINTS].sort(),
    );
  });

  it("requires reasonCode on POST /stamp-returns (CreateStampReturnDto)", async () => {
    await stamps.createStampReturn("t", {
      stampIds: ["s1"],
      organizationId: "o1",
      reasonCode: "UNUSED_SURPLUS",
      reason: "extra",
    });
    expect(lastCall().body).toMatchObject({ reasonCode: "UNUSED_SURPLUS" });
  });
});

describe("OpenAPI-driven action gating", () => {
  it("offers product approve and reject for PENDING_APPROVAL only", () => {
    const pending = productActions("PENDING_APPROVAL");
    expect(pending.approve).toBe(true);
    expect(pending.reject).toBe(true);
    for (const status of ["DRAFT", "ACTIVE", "SUSPENDED", "DISCONTINUED", "REJECTED"]) {
      expect(productActions(status).approve).toBe(false);
      expect(productActions(status).reject).toBe(false);
    }
  });

  it("offers approve/reject of pending variants on an ACTIVE product", () => {
    const actions = productActions("ACTIVE", { hasPendingVariants: true });
    expect(actions.approve).toBe(true);
    expect(actions.reject).toBe(true);
  });

  it("allows stamp order cancel only for DRAFT or SUBMITTED", () => {
    for (const status of ["DRAFT", "SUBMITTED"]) {
      expect(stampOrderActions(status).cancel).toBe(true);
    }
    for (const status of ["UNDER_REVIEW", "APPROVED", "REJECTED", "CANCELLED"]) {
      expect(stampOrderActions(status).cancel).toBe(false);
    }
  });

  it("allows stamp cancel only from ISSUED and never from PULLED", () => {
    expect(legalStampTransitions("ISSUED")).toContain("cancel");
    for (const status of ["ALLOCATED", "DELIVERED", "AFFIXED", "ACTIVATED", "IN_MARKET"]) {
      expect(legalStampTransitions(status)).not.toContain("cancel");
    }
    expect(legalStampTransitions("PULLED")).toEqual([]);
  });

  it("re-activates an edge gateway only when SUSPENDED", () => {
    expect(edgeGatewayActions("SUSPENDED")).toEqual({ suspend: false, activate: true });
    expect(edgeGatewayActions("ACTIVE")).toEqual({ suspend: true, activate: false });
  });

  it("hides edge device suspend/revoke once they cannot apply", () => {
    expect(edgeDeviceActions("ACTIVE")).toEqual({ suspend: true, revoke: true });
    expect(edgeDeviceActions("SUSPENDED")).toEqual({ suspend: false, revoke: true });
    expect(edgeDeviceActions("REVOKED")).toEqual({ suspend: false, revoke: false });
  });
});
