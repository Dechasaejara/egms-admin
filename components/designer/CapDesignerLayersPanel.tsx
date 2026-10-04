"use client";

import { CAP_DESIGNER_LAYERS, type CapDesignerLayerId } from "@/lib/cap-designer/layers";
import type { CapDesignState } from "@/lib/cap-designer/types";
import { t, type Locale } from "@/lib/i18n";

export function CapDesignerLayersPanel({
  locale,
  design,
  selectedLayer,
  onSelect,
  onToggleVisibility,
}: {
  locale: Locale;
  design: CapDesignState;
  selectedLayer: CapDesignerLayerId;
  onSelect: (id: CapDesignerLayerId) => void;
  onToggleVisibility: (key: keyof CapDesignState, value: boolean) => void;
}) {
  return (
    <aside className="cap-designer-panel cap-designer-panel-layers" aria-label={t(locale, "designer.panelLayers")}>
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
              <button
                type="button"
                className={`cap-designer-layer-item ${selected ? "is-selected" : ""}`.trim()}
                aria-current={selected ? "true" : undefined}
                onClick={() => onSelect(layer.id)}
              >
                <span className="cap-designer-layer-name">{t(locale, layer.labelKey)}</span>
                {visibilityKey ? (
                  <button
                    type="button"
                    className={`cap-designer-layer-eye ${hidden ? "is-off" : ""}`.trim()}
                    aria-label={t(locale, hidden ? "designer.layerShow" : "designer.layerHide")}
                    onClick={(event) => {
                      event.stopPropagation();
                      onToggleVisibility(visibilityKey, hidden);
                    }}
                  >
                    {hidden ? "◌" : "◉"}
                  </button>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
