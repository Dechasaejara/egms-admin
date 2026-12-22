"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { loadDesignerStampMarkForRecordAction } from "@/lib/actions/dotcode";
import { CapDesignerCanvasPanel } from "@/features/designer/components/CapDesignerCanvasPanel";
import { CapDesignerInspectorPanel } from "@/features/designer/components/CapDesignerControlsPanel";
import { applyLogoPasteFromClipboard } from "@/features/designer/components/CapDesignerLogoImageField";
import { CapDesignerNavPanel } from "@/features/designer/components/CapDesignerNavPanel";
import { CapDesignerToolbar } from "@/features/designer/components/CapDesignerToolbar";
import { useToast } from "@/components/ui/Toast";
import type { ProductVariant, Stamp } from "@/lib/api/types";
import type {
  DesignerSourceLoadingFacet,
  DesignerSourcePatch,
} from "@/features/designer/components/CapDesignerStudio";
import type { CapDesignerLayerId } from "@/lib/cap-designer/layers";
import { PRINT_FONT_HREF } from "@/lib/cap-designer/print-fonts";
import type { CanvasBgMode } from "@/lib/cap-designer/print-tokens";
import type { CapDesignRegistryContext } from "@/lib/cap-designer/registry";
import { capPreviewSvg } from "@/lib/cap-designer/svg";
import type { CapTuningKey } from "@/lib/cap-designer/tuning-fields";
import { EMPTY_STAMP_IDENTITY, syncStampIdentity } from "@/lib/cap-designer/stamp-identity";
import { applyArtworkFormat, type ArtworkFormat, type CapDesignState } from "@/lib/cap-designer/types";
import { t, type Locale } from "@/lib/i18n";

export function CapDesigner({
  locale,
  initialDesign,
  registryContext,
  sourceRevision,
  sourceLoadingFacet,
  organizationSelected,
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
  onSourceChange,
}: {
  locale: Locale;
  initialDesign: CapDesignState;
  registryContext: CapDesignRegistryContext;
  sourceRevision: number;
  sourceLoadingFacet: DesignerSourceLoadingFacet;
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
  variants: ProductVariant[];
  productVariantId: string;
  stampPickerStamps: Stamp[];
  stampId: string;
  stampQuery: string;
  onStampQueryChange: (value: string) => void;
  onSourceChange: (patch: DesignerSourcePatch) => void;
}) {
  const toast = useToast();
  const [design, setDesign] = useState<CapDesignState>(initialDesign);
  const [zoom, setZoom] = useState(1);
  const [showGuides, setShowGuides] = useState(true);
  const [showArtboardCard, setShowArtboardCard] = useState(true);
  const [selectedLayer, setSelectedLayer] = useState<CapDesignerLayerId>("document");
  const [dotMarkStatus, setDotMarkStatus] = useState<
    "idle" | "loading" | "ready" | "missing" | "error"
  >("idle");
  const [dotMarkMessage, setDotMarkMessage] = useState("");
  const dotMarkRequest = useRef(0);

  const previewSvg = useMemo(() => capPreviewSvg(design, showGuides), [design, showGuides]);

  useEffect(() => {
    setDesign(initialDesign);
  }, [sourceRevision, initialDesign]);

  useEffect(() => {
    if (!stampId.trim()) {
      setDotMarkStatus("idle");
      setDotMarkMessage("");
      setDesign((current) => {
        if (!current.stampUid.trim() && !current.dotBitsBase64) return current;
        return {
          ...current,
          ...EMPTY_STAMP_IDENTITY,
          dotBitsBase64: "",
          dotMarkPitchMm: 0.25,
        };
      });
      return;
    }
    const pickerUid = stampPickerStamps.find((row) => row.id === stampId)?.uid?.trim() ?? "";
    if (!pickerUid) return;
    setDesign((current) => {
      if (current.stampUid.trim() === pickerUid) return current;
      return { ...current, ...syncStampIdentity(pickerUid) };
    });
  }, [stampId, stampPickerStamps]);

  function patch<K extends keyof CapDesignState>(key: K, value: CapDesignState[K]) {
    setDesign((current) => ({ ...current, [key]: value }));
  }

  function mergeDesign(patch: Partial<CapDesignState>) {
    setDesign((current) => ({ ...current, ...patch }));
  }

  function patchTuning(key: CapTuningKey, value: number) {
    patch(key, value);
  }

  const refreshDotMark = useCallback(
    async (recordId: string) => {
      const trimmed = recordId.trim();
      if (!trimmed) {
        setDotMarkStatus("idle");
        setDotMarkMessage("");
        return;
      }
      const requestId = dotMarkRequest.current + 1;
      dotMarkRequest.current = requestId;
      setDotMarkStatus("loading");
      setDotMarkMessage("");
      const result = await loadDesignerStampMarkForRecordAction(trimmed);
      if (dotMarkRequest.current !== requestId) return;

      if (result.ok) {
        setDesign((current) => {
          const pickerUid = stampPickerStamps.find((row) => row.id === trimmed)?.uid?.trim() ?? "";
          const stampUid = pickerUid || current.stampUid.trim() || result.identity?.stampUid?.trim() || "";
          const identity = stampUid ? { ...syncStampIdentity(stampUid) } : {};
          return {
            ...current,
            ...identity,
            dotBitsBase64: result.dotBitsBase64,
            dotMarkPitchMm: result.pitchMm,
          };
        });
        setDotMarkStatus("ready");
        setDotMarkMessage("");
        return;
      }

      setDesign((current) => ({
        ...current,
        dotBitsBase64: "",
        dotMarkPitchMm: 0.25,
      }));
      if (result.reason === "not_found" || result.reason === "no_bits") {
        setDotMarkStatus("missing");
        setDotMarkMessage(result.message);
        return;
      }
      setDotMarkStatus("error");
      setDotMarkMessage(result.message);
      toast.show(result.message, "error");
    },
    [stampPickerStamps, toast],
  );

  useEffect(() => {
    if (!stampId || !design.showDotCode) {
      setDotMarkStatus("idle");
      setDotMarkMessage("");
      if (!stampId) {
        setDesign((current) => ({
          ...current,
          stampUid: "",
          dotCode: "",
          uiId: "",
          dotBitsBase64: "",
          dotMarkPitchMm: 0.25,
        }));
      }
      return;
    }
    const handle = window.setTimeout(() => {
      void refreshDotMark(stampId);
    }, 450);
    return () => window.clearTimeout(handle);
  }, [stampId, design.showDotCode, refreshDotMark]);

  function patchFormat(format: ArtworkFormat) {
    setDesign((current) => applyArtworkFormat(current, format));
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
        organizations={organizations}
        organizationId={organizationId}
        products={products}
        productId={productId}
        variants={variants}
        productVariantId={productVariantId}
        stampPickerStamps={stampPickerStamps}
        stampId={stampId}
        stampQuery={stampQuery}
        onStampQueryChange={onStampQueryChange}
        sourceLoadingFacet={sourceLoadingFacet}
        onSourceChange={onSourceChange}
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
          dotMarkStatus={dotMarkStatus}
          dotMarkMessage={dotMarkMessage}
          selectedStampId={stampId}
          stampPickerStamps={stampPickerStamps}
          onPatch={patch}
          onMergeDesign={mergeDesign}
          onPatchTuning={patchTuning}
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
