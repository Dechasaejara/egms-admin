"use client";

import { Suspense, type ReactNode } from "react";
import { geoLabel } from "@/components/ui/Bilingual";
import { variantDisplayName } from "@/lib/cap-designer/variant";
import type {
  DesignerSourceLoadingFacet,
  DesignerSourcePatch,
} from "@/components/designer/CapDesignerStudio";
import { DropdownField } from "@/components/ui/Dropdown";
import type { ProductVariant, Stamp } from "@/lib/api/types";
import { DESIGNER_STAMP_PICKER_LIMIT } from "@/lib/cap-designer/stamp-picker";
import { statusLabel, t, type Locale } from "@/lib/i18n";

type OrganizationOption = {
  id: string;
  legalNameEn: string;
  legalNameAm?: string;
};

type ProductOption = {
  id: string;
  nameEn: string;
  nameAm?: string;
  brandNameEn?: string;
  brandNameAm?: string;
};

function stampOptionLabel(locale: Locale, stamp: Stamp) {
  const uid = stamp.uid?.trim();
  const status = stamp.status ? statusLabel(locale, stamp.status) : "";
  if (uid) {
    return status ? `${uid} · ${status}` : uid;
  }
  return `${stamp.id.slice(0, 8)}…${status ? ` · ${status}` : ""}`;
}

function SourceFilterField({
  facet,
  loadingFacet,
  children,
}: {
  facet: NonNullable<DesignerSourceLoadingFacet>;
  loadingFacet: DesignerSourceLoadingFacet;
  children: ReactNode;
}) {
  const busy = loadingFacet === facet;
  return (
    <div
      className={`cap-designer-source-field${busy ? " is-loading" : ""}`}
      aria-busy={busy}
    >
      {children}
    </div>
  );
}

function CapDesignerSourceFiltersInner({
  locale,
  organizations,
  organizationId,
  products,
  productId,
  variants,
  productVariantId,
  stamps,
  stampId,
  loadingFacet,
  onSourceChange,
}: {
  locale: Locale;
  organizations: OrganizationOption[];
  products: ProductOption[];
  organizationId: string;
  productId: string;
  variants: ProductVariant[];
  productVariantId: string;
  stamps: Stamp[];
  stampId: string;
  loadingFacet: DesignerSourceLoadingFacet;
  onSourceChange: (patch: DesignerSourcePatch) => void;
}) {
  return (
    <section
      className="cap-designer-source"
      aria-label={t(locale, "designer.sourceTitle")}
    >
      <p className="cap-designer-source-kicker">{t(locale, "designer.sourceTitle")}</p>
      <div className="cap-designer-source-filters">
        <SourceFilterField facet="organization" loadingFacet={loadingFacet}>
          <DropdownField
            label={t(locale, "designer.organization")}
            locale={locale}
            value={organizationId}
            searchable
            onValueChange={(next) =>
              onSourceChange({
                organizationId: next || null,
                productId: null,
                productVariantId: null,
                stampId: null,
              })
            }
            placeholder={t(locale, "designer.organizationPlaceholder")}
            options={organizations.map((org) => ({
              value: org.id,
              label: geoLabel({ nameEn: org.legalNameEn, nameAm: org.legalNameAm }, locale),
              searchText: [org.legalNameEn, org.legalNameAm].filter(Boolean).join(" "),
            }))}
          />
        </SourceFilterField>
        <SourceFilterField facet="product" loadingFacet={loadingFacet}>
          <DropdownField
            label={t(locale, "designer.product")}
            locale={locale}
            value={productId}
            disabled={!organizationId}
            searchable
            onValueChange={(next) =>
              onSourceChange({
                productId: next || null,
                productVariantId: null,
                stampId: null,
              })
            }
            placeholder={t(locale, "designer.productPlaceholder")}
            options={products.map((product) => ({
              value: product.id,
              label: geoLabel(
                {
                  nameEn: product.brandNameEn || product.nameEn,
                  nameAm: product.brandNameAm || product.nameAm,
                },
                locale,
              ),
              searchText: [product.nameEn, product.nameAm, product.brandNameEn, product.brandNameAm]
                .filter(Boolean)
                .join(" "),
            }))}
          />
        </SourceFilterField>
        <SourceFilterField facet="variant" loadingFacet={loadingFacet}>
          <DropdownField
            label={t(locale, "designer.productVariant")}
            locale={locale}
            value={productVariantId}
            disabled={!productId}
            searchable
            clearable
            onValueChange={(next) =>
              onSourceChange({ productVariantId: next || null, stampId: null })
            }
            placeholder={t(locale, "designer.productVariantPlaceholder")}
            options={variants.map((variant) => ({
              value: variant.id,
              label: variantDisplayName(locale, variant),
              searchText: [variant.code, variant.nameEn, variant.nameAm, variant.sku]
                .filter(Boolean)
                .join(" "),
            }))}
          />
        </SourceFilterField>
        <SourceFilterField facet="stamp" loadingFacet={loadingFacet}>
          <DropdownField
            label={t(locale, "designer.stampSample")}
            locale={locale}
            value={stampId}
            disabled={!organizationId || !productId}
            searchable
            clearable
            onValueChange={(next) => onSourceChange({ stampId: next || null })}
            placeholder={t(locale, "designer.stampPlaceholder")}
            options={stamps.map((stamp) => ({
              value: stamp.id,
              label: stampOptionLabel(locale, stamp),
              searchText: [stamp.uid, stamp.id, stamp.status].filter(Boolean).join(" "),
            }))}
          />
        </SourceFilterField>
      </div>
      <p className="cap-designer-source-note">
        {t(locale, "designer.sourceIdentityNote")}{" "}
        {stamps.length > 0
          ? t(locale, "designer.sourceStampLimit", { count: DESIGNER_STAMP_PICKER_LIMIT })
          : null}
      </p>
    </section>
  );
}

export function CapDesignerSourceFilters(
  props: Parameters<typeof CapDesignerSourceFiltersInner>[0],
) {
  return (
    <Suspense fallback={null}>
      <CapDesignerSourceFiltersInner {...props} />
    </Suspense>
  );
}