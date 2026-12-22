import type {
  ComplianceRule,
  Facility,
  Organization,
  Product,
  Stamp,
  StampOrder,
} from "@/lib/api/types";
import { verificationExpressionDefaults } from "@/features/compliance-rules/compliance-rule-form";
import { t, type Locale } from "@/lib/i18n";
import { batchesFromStampOrder } from "@/lib/uid-batch";

export type StampGridLookups = {
  organizations: Record<string, Pick<Organization, "legalNameEn" | "legalNameAm">>;
  products: Record<string, Pick<Product, "nameEn" | "nameAm">>;
  facilities: Record<string, Pick<Facility, "nameEn" | "nameAm">>;
};

export function buildStampGridLookups(input: {
  organizations?: Organization[];
  products?: Product[];
  facilities?: Facility[];
}): StampGridLookups {
  return {
    organizations: Object.fromEntries(
      (input.organizations ?? []).map((org) => [
        org.id,
        { legalNameEn: org.legalNameEn, legalNameAm: org.legalNameAm },
      ]),
    ),
    products: Object.fromEntries(
      (input.products ?? []).map((product) => [
        product.id,
        { nameEn: product.nameEn, nameAm: product.nameAm },
      ]),
    ),
    facilities: Object.fromEntries(
      (input.facilities ?? []).map((facility) => [
        facility.id,
        { nameEn: facility.nameEn, nameAm: facility.nameAm },
      ]),
    ),
  };
}

export function stampOrderMetrics(order: StampOrder) {
  const items = order.items ?? [];
  const lineCount = items.length;
  const requestedTotal = items.reduce(
    (sum, item) => sum + (item.requestedQty ?? 0),
    0,
  );
  const batchCount = batchesFromStampOrder(order).length;
  const productLabels = [
    ...new Set(
      items
        .map((item) => item.product?.nameEn ?? item.product?.nameAm ?? item.productId)
        .filter(Boolean),
    ),
  ];
  return { lineCount, requestedTotal, batchCount, productLabels };
}

export function complianceRuleGridSummary(locale: Locale, rule: ComplianceRule) {
  const expression = (rule.expression ?? {}) as Record<string, unknown>;
  if (rule.category === "VERIFICATION") {
    const values = verificationExpressionDefaults(expression);
    return t(locale, "admin.ruleSummaryVerification", {
      scans: values.scanCountThreshold,
      window: values.scanCountWindowMinutes,
      distance: values.distanceThresholdKm,
    });
  }
  const notes = typeof expression.notes === "string" ? expression.notes.trim() : "";
  return notes || "—";
}

export function stampGridSearchText(stamp: Stamp, lookups: StampGridLookups) {
  const org = stamp.organizationId
    ? lookups.organizations[stamp.organizationId]
    : undefined;
  const product = stamp.productId ? lookups.products[stamp.productId] : undefined;
  const facility = stamp.facilityId
    ? lookups.facilities[stamp.facilityId]
    : undefined;
  return [
    stamp.uid,
    stamp.id,
    stamp.status,
    stamp.batchId,
    stamp.organizationId,
    org?.legalNameEn,
    org?.legalNameAm,
    stamp.productId,
    product?.nameEn,
    product?.nameAm,
    stamp.facilityId,
    facility?.nameEn,
    facility?.nameAm,
  ]
    .filter(Boolean)
    .join(" ");
}

export function stampGridSortValues(stamp: Stamp, lookups: StampGridLookups) {
  const org = stamp.organizationId
    ? lookups.organizations[stamp.organizationId]
    : undefined;
  const product = stamp.productId ? lookups.products[stamp.productId] : undefined;
  const facility = stamp.facilityId
    ? lookups.facilities[stamp.facilityId]
    : undefined;
  return {
    uid: stamp.uid ?? stamp.id,
    organization: org?.legalNameEn ?? stamp.organizationId ?? "",
    product: product?.nameEn ?? stamp.productId ?? "",
    batch: stamp.batchId ?? "",
    facility: facility?.nameEn ?? stamp.facilityId ?? "",
    status: stamp.status ?? "",
    created: stamp.createdAt ?? "",
  };
}
