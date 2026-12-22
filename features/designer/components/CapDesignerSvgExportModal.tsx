"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { FormModal } from "@/components/ui/CreateModal";
import { SwitchField } from "@/components/ui/SwitchField";
import {
  defaultCapExportLayers,
  laserMarkExportLayers,
  type CapExportLayers,
} from "@/lib/cap-designer/export-layers";
import {
  capFileSlug,
  capFlatSvg,
  downloadTextFile,
} from "@/lib/cap-designer/svg";
import type { CapDesignState } from "@/lib/cap-designer/types";
import { t, type Locale } from "@/lib/i18n";

type LayerKey = keyof CapExportLayers;
type ExportPreset = "laser" | "full" | "custom";

const CAP_TOGGLE_KEYS: { key: LayerKey; labelKey: `designer.export.${string}` }[] = [
  { key: "includeRings", labelKey: "designer.export.includeRings" },
  { key: "includeSidePanels", labelKey: "designer.export.includeSidePanels" },
  { key: "includeCompanyName", labelKey: "designer.export.includeCompanyName" },
  { key: "includeAuthority", labelKey: "designer.export.includeAuthority" },
  { key: "includeStampMark", labelKey: "designer.export.includeStampMark" },
  { key: "includeMarkFrame", labelKey: "designer.export.includeMarkFrame" },
  { key: "includeUiId", labelKey: "designer.export.includeUiId" },
  { key: "includeProductName", labelKey: "designer.export.includeProductName" },
  { key: "includeExpiry", labelKey: "designer.export.includeExpiry" },
];

const STICKER_TOGGLE_KEYS: { key: LayerKey; labelKey: `designer.export.${string}` }[] = [
  { key: "includeStickerFrame", labelKey: "designer.export.includeStickerFrame" },
  { key: "includeStampMark", labelKey: "designer.export.includeStampMark" },
  { key: "includeMarkFrame", labelKey: "designer.export.includeMarkFrame" },
  { key: "includeUiId", labelKey: "designer.export.includeUiId" },
  { key: "includeAuthority", labelKey: "designer.export.includeAuthority" },
  { key: "includeProductName", labelKey: "designer.export.includeProductName" },
  { key: "includeExpiry", labelKey: "designer.export.includeExpiry" },
];

function layersMatch(a: CapExportLayers, b: CapExportLayers) {
  return (Object.keys(a) as LayerKey[]).every((key) => a[key] === b[key]);
}

export function CapDesignerSvgExportModal({
  locale,
  open,
  onClose,
  design,
  includePreviewCard,
  onDownloaded,
}: {
  locale: Locale;
  open: boolean;
  onClose: () => void;
  design: CapDesignState;
  includePreviewCard: boolean;
  onDownloaded: () => void;
}) {
  const [layers, setLayers] = useState<CapExportLayers>(() =>
    laserMarkExportLayers(design),
  );

  useEffect(() => {
    if (!open) return;
    // Laser-first: printers need mark paths without cap rings / mark frame rect.
    setLayers(laserMarkExportLayers(design));
    // Reset only when the dialog opens — not on every design identity change.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- open gate
  }, [open]);

  const previewSvg = useMemo(() => {
    const studioMat =
      includePreviewCard &&
      (layers.includeRings || layers.includeStickerFrame || layers.includeMarkFrame);
    return capFlatSvg(design, {
      includePreviewCard: studioMat,
      layers,
    });
  }, [design, includePreviewCard, layers]);

  const toggleKeys =
    design.format === "sticker" ? STICKER_TOGGLE_KEYS : CAP_TOGGLE_KEYS;

  const preset: ExportPreset = useMemo(() => {
    if (layersMatch(layers, laserMarkExportLayers(design))) return "laser";
    if (layersMatch(layers, defaultCapExportLayers(design))) return "full";
    return "custom";
  }, [design, layers]);

  const includedCount = toggleKeys.filter(({ key }) => layers[key]).length;

  function setLayer(key: LayerKey, value: boolean) {
    setLayers((prev) => ({ ...prev, [key]: value }));
  }

  function download() {
    downloadTextFile(
      `${capFileSlug(design)}-artwork.svg`,
      previewSvg,
      "image/svg+xml;charset=utf-8",
    );
    onDownloaded();
    onClose();
  }

  return (
    <FormModal
      locale={locale}
      open={open}
      onClose={onClose}
      size="wide"
      title={t(locale, "designer.export.svgTitle")}
      description={t(locale, "designer.export.svgBody")}
      footer={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t(locale, "common.cancel")}
          </Button>
          <Button type="button" variant="primary" onClick={download}>
            {t(locale, "designer.export.download")}
          </Button>
        </>
      }
    >
      <div className="cap-designer-svg-export">
        <section className="cap-designer-svg-export-stage" aria-label={t(locale, "designer.export.previewLabel")}>
          <div className="cap-designer-svg-export-stage-head">
            <span className="cap-designer-svg-export-badge">
              {t(locale, "designer.export.previewLabel")}
            </span>
            <span className="cap-designer-svg-export-meta">
              {design.format === "sticker"
                ? t(locale, "designer.export.formatSticker")
                : t(locale, "designer.export.formatCap")}
              {" · "}
              {t(locale, "designer.export.layersOn", { count: includedCount })}
            </span>
          </div>
          <div
            className={`cap-designer-svg-export-preview is-${design.format}`}
            dangerouslySetInnerHTML={{ __html: previewSvg }}
          />
        </section>

        <aside className="cap-designer-svg-export-controls">
          <div className="cap-designer-svg-export-panel">
            <p className="label">{t(locale, "designer.export.presetLegend")}</p>
            <div
              className="cap-designer-seg"
              role="group"
              aria-label={t(locale, "designer.export.presetLegend")}
            >
              <button
                type="button"
                className={preset === "laser" ? "is-active" : undefined}
                aria-pressed={preset === "laser"}
                onClick={() => setLayers(laserMarkExportLayers(design))}
              >
                {t(locale, "designer.export.presetLaser")}
              </button>
              <button
                type="button"
                className={preset === "full" ? "is-active" : undefined}
                aria-pressed={preset === "full"}
                onClick={() => setLayers(defaultCapExportLayers(design))}
              >
                {t(locale, "designer.export.presetFull")}
              </button>
            </div>
            {preset === "custom" ? (
              <p className="cap-designer-svg-export-hint">
                {t(locale, "designer.export.presetCustomHint")}
              </p>
            ) : null}
          </div>

          <fieldset className="cap-designer-svg-export-toggles">
            <legend className="label">{t(locale, "designer.export.includeLegend")}</legend>
            <div className="cap-designer-svg-export-toggle-list">
              {toggleKeys.map(({ key, labelKey }) => (
                <SwitchField
                  key={key}
                  className="cap-designer-svg-export-switch"
                  label={t(locale, labelKey)}
                  checked={layers[key]}
                  onCheckedChange={(checked) => setLayer(key, checked)}
                />
              ))}
            </div>
          </fieldset>
        </aside>
      </div>
    </FormModal>
  );
}
