"use client";

import { CapDesignerDownloadMenu } from "@/components/designer/CapDesignerDownloadMenu";
import { CapDesignerProductFilter } from "@/components/designer/CapDesignerProductFilter";
import { CapDesignerSelect } from "@/components/designer/CapDesignerParts";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import {
  DESIGNER_PRESET_IDS,
  type DesignerPresetId,
} from "@/lib/cap-designer/presets";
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
  presetId,
  organizations,
  organizationId,
  products,
  productId,
  onPresetChange,
  onNotify,
  onError,
  includePreviewCard,
}: {
  locale: Locale;
  design: CapDesignState;
  registryContext: CapDesignRegistryContext;
  presetId: DesignerPresetId;
  organizations: OrganizationOption[];
  organizationId: string;
  products: ProductOption[];
  productId: string;
  onPresetChange: (preset: DesignerPresetId) => void;
  onNotify: (
    key: "designer.toastSvg" | "designer.toastPng" | "designer.toastSpec" | "designer.toastDataJson",
  ) => void;
  onError: () => void;
  includePreviewCard: boolean;
}) {
  const contextLine =
    registryContext.organizationName || registryContext.productName
      ? [registryContext.organizationName, registryContext.productName].filter(Boolean).join(" · ")
      : null;

  return (
    <header className="cap-designer-toolbar cap-designer-toolbar-minimal" aria-label={t(locale, "designer.studioTitle")}>
      <div className="cap-designer-toolbar-row">
        <div className="cap-designer-toolbar-brand">
          <h1 className="cap-designer-toolbar-title">{t(locale, "designer.title")}</h1>
          {contextLine ? <p className="cap-designer-toolbar-context">{contextLine}</p> : null}
        </div>
      </div>

      <div className="cap-designer-toolbar-scope">
        <OrganizationScopeFilter
          locale={locale}
          organizations={organizations}
          value={organizationId}
          includeAll
          alsoClear={["productId"]}
        />
        <CapDesignerProductFilter
          locale={locale}
          products={products}
          value={productId}
          disabled={!organizationId}
        />
        <label className="cap-designer-preset cap-designer-toolbar-field">
          <span className="label">{t(locale, "designer.presetLabel")}</span>
          <CapDesignerSelect
            locale={locale}
            value={presetId}
            onChange={(value) => onPresetChange(value as DesignerPresetId)}
            options={DESIGNER_PRESET_IDS.map((id) => ({
              value: id,
              label: t(locale, `designer.preset.${id}`),
            }))}
          />
        </label>
        <div className="cap-designer-toolbar-download">
          <span className="label cap-designer-toolbar-download-label">{t(locale, "designer.downloadMenu")}</span>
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
    </header>
  );
}
