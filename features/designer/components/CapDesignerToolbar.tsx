"use client";

import { CapDesignerDownloadMenu } from "@/features/designer/components/CapDesignerDownloadMenu";
import { CapDesignerSourceFilters } from "@/features/designer/components/CapDesignerSourceFilters";
import { CapDesignerStampSearch } from "@/features/designer/components/CapDesignerStampSearch";
import type { ProductVariant, Stamp } from "@/lib/api/types";
import type {
  DesignerSourceLoadingFacet,
  DesignerSourcePatch,
} from "@/features/designer/components/CapDesignerStudio";
import type { CapDesignRegistryContext } from "@/lib/cap-designer/registry";
import type { CapDesignState } from "@/lib/cap-designer/types";
import { t, type Locale } from "@/lib/i18n";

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

export function CapDesignerToolbar({
  locale,
  design,
  registryContext,
  organizations,
  organizationId,
  products,
  productId,
  variants,
  productVariantId,
  stampPickerStamps,
  stampId,
  stampQuery,
  onStampQueryChange,
  sourceLoadingFacet,
  onSourceChange,
  onNotify,
  onError,
  includePreviewCard,
}: {
  locale: Locale;
  design: CapDesignState;
  registryContext: CapDesignRegistryContext;
  organizations: OrganizationOption[];
  organizationId: string;
  products: ProductOption[];
  productId: string;
  variants: ProductVariant[];
  productVariantId: string;
  stampPickerStamps: Stamp[];
  stampId: string;
  stampQuery: string;
  onStampQueryChange: (value: string) => void;
  sourceLoadingFacet: DesignerSourceLoadingFacet;
  onSourceChange: (patch: DesignerSourcePatch) => void;
  onNotify: (
    key: "designer.toastSvg" | "designer.toastPng" | "designer.toastSpec" | "designer.toastDataJson",
  ) => void;
  onError: () => void;
  includePreviewCard: boolean;
}) {
  const contextLine =
    registryContext.organizationName || registryContext.productName
      ? [
          registryContext.organizationName,
          registryContext.productVariantName || registryContext.productName,
        ]
          .filter(Boolean)
          .join(" · ")
      : null;

  return (
    <header
      className="cap-designer-toolbar cap-designer-toolbar-minimal"
      aria-label={t(locale, "designer.studioTitle")}
    >
      <div className="cap-designer-toolbar-row">
        <div className="cap-designer-toolbar-brand">
          <h1 className="cap-designer-toolbar-title">{t(locale, "designer.title")}</h1>
          {contextLine ? <p className="cap-designer-toolbar-context">{contextLine}</p> : null}
        </div>

        <div className="cap-designer-toolbar-search">
          <CapDesignerStampSearch
            locale={locale}
            value={stampQuery}
            onValueChange={onStampQueryChange}
            busy={sourceLoadingFacet === "stamp"}
            onClear={() => onSourceChange({ stampId: null })}
            onSelect={(hit) =>
              onSourceChange({
                organizationId: hit.organizationId || organizationId || null,
                productId: null,
                productVariantId: null,
                stampId: hit.resourceId,
              })
            }
          />
        </div>

        <div className="cap-designer-toolbar-actions">
          <CapDesignerDownloadMenu
            locale={locale}
            design={design}
            registryContext={registryContext}
            includePreviewCard={includePreviewCard}
            onNotify={onNotify}
            onError={onError}
          />
        </div>
      </div>

      <div className="cap-designer-toolbar-scope">
        <CapDesignerSourceFilters
          locale={locale}
          organizations={organizations}
          organizationId={organizationId}
          products={products}
          productId={productId}
          variants={variants}
          productVariantId={productVariantId}
          stamps={stampPickerStamps}
          stampId={stampId}
          loadingFacet={sourceLoadingFacet}
          onSourceChange={onSourceChange}
        />
      </div>
    </header>
  );
}
