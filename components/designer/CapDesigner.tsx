"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CapDesignerCanvasPanel } from "@/components/designer/CapDesignerCanvasPanel";
import { CapDesignerInspectorPanel } from "@/components/designer/CapDesignerControlsPanel";
import { applyLogoPasteFromClipboard } from "@/components/designer/CapDesignerLogoImageField";
import { CapDesignerNavPanel } from "@/components/designer/CapDesignerNavPanel";
import { CapDesignerToolbar } from "@/components/designer/CapDesignerToolbar";
import { useToast } from "@/components/ui/Toast";
import { syncStampIdentity } from "@/lib/cap-designer/stamp-identity";
import type { CapDesignerLayerId } from "@/lib/cap-designer/layers";
import { PRINT_FONT_HREF } from "@/lib/cap-designer/print-fonts";
import type { CanvasBgMode } from "@/lib/cap-designer/print-tokens";
import {
  applyDesignerPreset,
  inferDesignerPreset,
  type DesignerPresetId,
} from "@/lib/cap-designer/presets";
import type { CapDesignRegistryContext } from "@/lib/cap-designer/registry";
import { capPreviewSvg } from "@/lib/cap-designer/svg";
import type { CapTuningKey } from "@/lib/cap-designer/tuning-fields";
import { applyArtworkFormat, type ArtworkFormat, type CapDesignState } from "@/lib/cap-designer/types";
import { t, type Locale } from "@/lib/i18n";

export function CapDesigner({
  locale,
  initialDesign,
  registryContext,
  organizationSelected,
  organizations,
  organizationId,
  products,
  productId,
}: {
  locale: Locale;
  initialDesign: CapDesignState;
  registryContext: CapDesignRegistryContext;
  organizationSelected: boolean;
  organizations: { id: string; legalNameEn: string; legalNameAm?: string }[];
  organizationId: string;
  products: {
    id: string;
    nameEn: string;
    nameAm?: string;
    brandNameEn?: string;
    brandNameAm?: string;
  }[];
  productId: string;
}) {
  const toast = useToast();
  const [design, setDesign] = useState<CapDesignState>(initialDesign);
  const [presetId, setPresetId] = useState<DesignerPresetId>(() => inferDesignerPreset(initialDesign));
  const [zoom, setZoom] = useState(1);
  const [showGuides, setShowGuides] = useState(true);
  const [showArtboardCard, setShowArtboardCard] = useState(true);
  const [selectedLayer, setSelectedLayer] = useState<CapDesignerLayerId>("document");

  const previewSvg = useMemo(() => capPreviewSvg(design, showGuides), [design, showGuides]);

  function patch<K extends keyof CapDesignState>(key: K, value: CapDesignState[K]) {
    setDesign((current) => ({ ...current, [key]: value }));
  }

  function mergeDesign(patch: Partial<CapDesignState>) {
    setDesign((current) => ({ ...current, ...patch }));
  }

  function patchTuning(key: CapTuningKey, value: number) {
    patch(key, value);
  }

  function patchStampIdentity(value: string) {
    setDesign((current) => ({ ...current, ...syncStampIdentity(value) }));
  }

  function patchFormat(format: ArtworkFormat) {
    setDesign((current) => applyArtworkFormat(current, format));
    setZoom(1);
  }

  function applyPreset(next: DesignerPresetId) {
    setPresetId(next);
    setDesign((current) => applyDesignerPreset(current, next));
    setZoom(1);
  }

  const applyLogoImage = useCallback(
    (dataUrl: string, target: "morLogoDataUrl" | "companyLogoDataUrl" = "companyLogoDataUrl") => {
      setDesign((current) => ({
        ...current,
        [target]: dataUrl,
        ...(target === "morLogoDataUrl"
          ? { showMorLogo: true, morLogoPreset: "custom" }
          : { showCompanyLogo: true, companyLogoPreset: "custom" }),
      }));
      toast.show(t(locale, "designer.toastLogoImage"), "ok");
    },
    [locale, toast],
  );

  useEffect(() => {
    function onPaste(event: ClipboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable=true]")) return;
      const data = event.clipboardData;
      if (!data) return;
      if (![...data.items].some((item) => item.type.startsWith("image/"))) return;
      event.preventDefault();
      void applyLogoPasteFromClipboard(
        data,
        (url) =>
          applyLogoImage(
            url,
            selectedLayer === "morLogo" ? "morLogoDataUrl" : "companyLogoDataUrl",
          ),
        () => toast.show(t(locale, "common.actionFailed"), "error"),
      );
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [applyLogoImage, locale, selectedLayer, toast]);

  function notify(
    key: "designer.toastSvg" | "designer.toastPng" | "designer.toastSpec" | "designer.toastDataJson",
  ) {
    toast.show(t(locale, key), "ok");
  }

  return (
    <div className="cap-designer cap-designer-studio">
      <link rel="stylesheet" href={PRINT_FONT_HREF} />
      <CapDesignerToolbar
        locale={locale}
        design={design}
        registryContext={registryContext}
        presetId={presetId}
        organizations={organizations}
        organizationId={organizationId}
        products={products}
        productId={productId}
        onPresetChange={applyPreset}
        onNotify={notify}
        onError={() => toast.show(t(locale, "common.actionFailed"), "error")}
        includePreviewCard={showArtboardCard}
      />
      <div className="cap-designer-studio-body">
        <CapDesignerNavPanel
          locale={locale}
          design={design}
          selectedLayer={selectedLayer}
          onSelect={setSelectedLayer}
          onToggleVisibility={(key, hidden) => patch(key, !hidden)}
          onFormatChange={patchFormat}
        />
        <CapDesignerCanvasPanel
          locale={locale}
          previewSvg={previewSvg}
          design={design}
          zoom={zoom}
          showGuides={showGuides}
          showArtboardCard={showArtboardCard}
          onZoomChange={setZoom}
          onToggleGuides={() => setShowGuides((value) => !value)}
          onToggleArtboardCard={() => setShowArtboardCard((value) => !value)}
          onCanvasBgChange={(mode: CanvasBgMode) => patch("canvasBg", mode)}
        />
        <CapDesignerInspectorPanel
          locale={locale}
          design={design}
          selectedLayer={selectedLayer}
          organizationSelected={organizationSelected}
          onPatch={patch}
          onMergeDesign={mergeDesign}
          onPatchTuning={patchTuning}
          onPatchStampIdentity={patchStampIdentity}
          onApplyLogoImage={applyLogoImage}
          onClearLogoImage={(target) => {
            patch(target, "");
            if (target === "morLogoDataUrl") patch("morLogoPreset", "ethiopia_seal");
            else patch("companyLogoPreset", "brewery_star");
          }}
          onLogoImageError={() => toast.show(t(locale, "common.actionFailed"), "error")}
        />
      </div>
    </div>
  );
}
