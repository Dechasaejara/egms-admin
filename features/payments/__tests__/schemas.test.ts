import { describe, expect, it } from "vitest";
import {
  PAYMENT_LIST_STATUSES,
  PAYMENT_MARK_PAID_PROVIDER,
  PAYMENT_PAYABLE_STATUSES,
  PAYMENTS_PERMISSIONS,
  isPayablePaymentStatus,
  listPaymentsQuerySchema,
  markPaymentPaidInputSchema,
  parseListPaymentsQuery,
  paymentIntentSchema,
  paymentListStatusSchema,
  safeParseListPaymentsQuery,
  safeParseMarkPaymentPaidInput,
} from "@/features/payments/schemas";
import {
  parsePaymentListStatus,
  parsePaymentsListUrlQuery,
} from "@/features/payments/schemas";
import {
  canManagePayments,
  canReadPayments,
  hasAdminSystem, // pragma: allowlist secret
} from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/api/types";

const CONTRACT_PAYMENT_STATUSES = [
  "PENDING",
  "PROCESSING",
  "FAILED",
  "SUCCESSFUL",
] as const;

const UNDOCUMENTED_PAYMENT_STATUSES = [
  "PAID",
  "COMPLETED",
  "CANCELLED",
  "DRAFT",
] as const;

function actor(permissions: string[]): AuthUser {
  return {
    id: "user_1",
    email: "ops@example.test",
    username: "ops",
    userType: "PLATFORM_ADMIN", // pragma: allowlist secret
    permissions,
  } as AuthUser;
}

describe("payment list status schema", () => {
  it("locks statuses used by the live list, payable set, and SUCCESSFUL paid label", () => {
    expect([...PAYMENT_LIST_STATUSES]).toEqual([...CONTRACT_PAYMENT_STATUSES]);
    expect(paymentListStatusSchema.options).toEqual([
      ...CONTRACT_PAYMENT_STATUSES,
    ]);
    expect([...PAYMENT_PAYABLE_STATUSES]).toEqual([
      "PENDING",
      "PROCESSING",
      "FAILED",
    ]);
  });

  it.each(CONTRACT_PAYMENT_STATUSES)("accepts documented status %s", (status) => {
    expect(paymentListStatusSchema.parse(status)).toBe(status);
    expect(parsePaymentListStatus(status)).toBe(status);
    expect(parsePaymentListStatus(status.toLowerCase())).toBe(status);
  });

  it.each(UNDOCUMENTED_PAYMENT_STATUSES)(
    "rejects undocumented status %s",
    (status) => {
      expect(paymentListStatusSchema.safeParse(status).success).toBe(false);
      expect(parsePaymentListStatus(status)).toBeUndefined();
    },
  );

  it("treats PENDING, PROCESSING, and FAILED as payable", () => {
    expect(isPayablePaymentStatus("pending")).toBe(true);
    expect(isPayablePaymentStatus("SUCCESSFUL")).toBe(false);
    expect(isPayablePaymentStatus("PAID")).toBe(false);
  });
});

describe("payments list query schema", () => {
  it("defaults page/limit to 1/20", () => {
    expect(parseListPaymentsQuery({})).toEqual({
      organizationId: undefined,
      status: undefined,
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("maps pageSize onto the wire limit", () => {
    expect(
      listPaymentsQuerySchema.parse({
        organizationId: "org_1",
        status: "FAILED",
        page: 2,
        pageSize: 50,
      }),
    ).toMatchObject({
      organizationId: "org_1",
      status: "FAILED",
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it("rejects undocumented status filters and oversized limits", () => {
    expect(safeParseListPaymentsQuery({ status: "PAID" }).success).toBe(false);
    expect(safeParseListPaymentsQuery({ limit: 101 }).success).toBe(false);
  });

  it("parses URL query through list-query helpers", () => {
    expect(
      parsePaymentsListUrlQuery({
        organizationId: "org_1",
        status: "processing",
        page: "4",
        pageSize: "10",
      }),
    ).toMatchObject({
      organizationId: "org_1",
      status: "PROCESSING",
      page: 4,
      pageSize: 10,
    });
  });
});

describe("mark-paid input schema", () => {
  it("locks the live BANK_TRANSFER provider and required reference", () => {
    expect(PAYMENT_MARK_PAID_PROVIDER).toBe("BANK_TRANSFER");
    expect(
      markPaymentPaidInputSchema.parse({
        provider: "BANK_TRANSFER",
        providerReference: "TX-1",
      }).providerReference,
    ).toBe("TX-1");
  });

  it("rejects undocumented providers and empty references", () => {
    expect(
      safeParseMarkPaymentPaidInput({
        provider: "CASH",
        providerReference: "TX-1",
      }).success,
    ).toBe(false);
    expect(
      safeParseMarkPaymentPaidInput({
        provider: "BANK_TRANSFER",
        providerReference: "",
      }).success,
    ).toBe(false);
  });

  it("accepts a documented payment record", () => {
    expect(
      paymentIntentSchema.parse({
        id: "pay_1",
        status: "PENDING",
        amount: 12,
        currency: "ETB",
        metadata: { periodKey: "2026-01", stampCount: 4 },
      }).id,
    ).toBe("pay_1");
  });
});

describe("payments permission gates", () => {
  it("locks /auth/me codes used by the payments slice", () => {
    expect(PAYMENTS_PERMISSIONS).toEqual({
      read: "payment:read",
      manage: "payment:manage",
      runInvoices: "admin:system", // pragma: allowlist secret
    });
  });

  it("reads with payment:read or payment:manage", () => {
    expect(canReadPayments(actor(["payment:read"]))).toBe(true);
    expect(canReadPayments(actor(["payment:manage"]))).toBe(true);
    expect(canReadPayments(actor(["stamp:read"]))).toBe(false);
    expect(canManagePayments(actor(["payment:manage"]))).toBe(true);
    expect(hasAdminSystem(actor(["admin:system"]))).toBe(true); // pragma: allowlist secret
  });
});
