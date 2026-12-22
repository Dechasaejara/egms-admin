"use client";

import { CAP_DESIGNER_LAYERS, type CapDesignerLayerId } from "@/lib/cap-designer/layers";
import type { ArtworkFormat, CapDesignState } from "@/lib/cap-designer/types";
import { t, type Locale } from "@/lib/i18n";

export function CapDesignerNavPanel({
  locale,
  design,
  selectedLayer,
  onSelect,
  onToggleVisibility,
  onFormatChange,
}: {
  locale: Locale;
  design: CapDesignState;
  selectedLayer: CapDesignerLayerId;
  onSelect: (id: CapDesignerLayerId) => void;
  onToggleVisibility: (key: keyof CapDesignState, value: boolean) => void;
  onFormatChange: (format: ArtworkFormat) => void;
}) {
  const isCap = design.format === "cap";

  return (
    <aside className="cap-designer-panel cap-designer-panel-nav" aria-label={t(locale, "designer.panelLayers")}>
      <div className="cap-designer-format-tabs" role="tablist" aria-label={t(locale, "designer.format.cap")}>
        <button
          type="button"
          role="tab"
          aria-selected={isCap}
          className={isCap ? "is-active" : undefined}
          onClick={() => onFormatChange("cap")}
        >
          {t(locale, "designer.format.cap")}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={!isCap}
          className={!isCap ? "is-active" : undefined}
          onClick={() => onFormatChange("sticker")}
        >
          {t(locale, "designer.format.sticker")}
        </button>
      </div>
      <header className="cap-designer-panel-head">
        <h2>{t(locale, "designer.panelLayers")}</h2>
      </header>
      <ul className="cap-designer-layer-list">
        {CAP_DESIGNER_LAYERS.map((layer) => {
          const selected = selectedLayer === layer.id;
          const visibilityKey = layer.visibilityKey;
          const hidden = visibilityKey ? !design[visibilityKey] : false;
          return (
            <li key={layer.id}>
              <div
                className={`cap-designer-layer-item ${selected ? "is-selected" : ""}`.trim()}
                aria-current={selected ? "true" : undefined}
              >
                <button
                  type="button"
                  className="cap-designer-layer-select"
                  onClick={() => onSelect(layer.id)}
                >
                  <span className="cap-designer-layer-name">{t(locale, layer.labelKey)}</span>
                </button>
                {visibilityKey ? (
                  <button
                    type="button"
                    className={`cap-designer-layer-eye ${hidden ? "is-off" : ""}`.trim()}
                    aria-label={t(locale, hidden ? "designer.layerShow" : "designer.layerHide")}
                    onClick={() => onToggleVisibility(visibilityKey, hidden)}
                  >
                    {hidden ? "◌" : "◉"}
                  </button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
      <footer className="cap-designer-nav-foot">
        <span>{t(locale, "designer.isoNote")}</span>
      </footer>
    </aside>
  );
}
