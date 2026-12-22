"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { artboardSize } from "@/lib/cap-designer/layout";
import { formatPhysicalSizeLabel, previewAspectRatio } from "@/lib/cap-designer/physical-size";
import { CANVAS_BG_MODES, type CanvasBgMode } from "@/lib/cap-designer/print-tokens";
import type { CapDesignState } from "@/lib/cap-designer/types";
import { t, type Locale } from "@/lib/i18n";

export const CAP_DESIGNER_ZOOM_MIN = 0.25;
export const CAP_DESIGNER_ZOOM_MAX = 4;
const ZOOM_STEP = 0.1;

export function clampCapDesignerZoom(value: number) {
  return Math.min(CAP_DESIGNER_ZOOM_MAX, Math.max(CAP_DESIGNER_ZOOM_MIN, Math.round(value * 100) / 100));
}

function zoomFromWheel(deltaY: number, current: number) {
  const factor = deltaY < 0 ? 1.08 : 1 / 1.08;
  return clampCapDesignerZoom(current * factor);
}

export function CapDesignerCanvasPanel({
  locale,
  previewSvg,
  design,
  zoom,
  showGuides,
  showArtboardCard,
  onZoomChange,
  onToggleGuides,
  onToggleArtboardCard,
  onCanvasBgChange,
}: {
  locale: Locale;
  previewSvg: string;
  design: CapDesignState;
  zoom: number;
  showGuides: boolean;
  showArtboardCard: boolean;
  onZoomChange: (zoom: number) => void;
  onToggleGuides: () => void;
  onToggleArtboardCard: () => void;
  onCanvasBgChange: (mode: CanvasBgMode) => void;
}) {
  const size = artboardSize(design.format);
  const isSticker = design.format === "sticker";
  const viewportRef = useRef<HTMLDivElement>(null);
  const artboardRef = useRef<HTMLDivElement>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ startX: number; startY: number; panX: number; panY: number } | null>(null);
  const [isPanning, setIsPanning] = useState(false);

  const nudgeZoom = useCallback(
    (delta: number) => {
      onZoomChange(clampCapDesignerZoom(zoom + delta));
    },
    [onZoomChange, zoom],
  );

  const fitToViewport = useCallback(() => {
    const viewport = viewportRef.current;
    const artboard = artboardRef.current;
    if (!viewport || !artboard) return;
    const pad = 48;
    const vw = viewport.clientWidth - pad;
    const vh = viewport.clientHeight - pad;
    const aw = artboard.offsetWidth;
    const ah = artboard.offsetHeight;
    if (aw <= 0 || ah <= 0) return;
    const next = clampCapDesignerZoom(Math.min(vw / aw, vh / ah));
    onZoomChange(next);
    setPan({ x: 0, y: 0 });
  }, [onZoomChange]);

  useEffect(() => {
    setPan({ x: 0, y: 0 });
  }, [design.format]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    function onWheel(event: WheelEvent) {
      if (!viewport?.contains(event.target as Node)) return;
      event.preventDefault();
      onZoomChange(zoomFromWheel(event.deltaY, zoom));
    }

    viewport.addEventListener("wheel", onWheel, { passive: false });
    return () => viewport.removeEventListener("wheel", onWheel);
  }, [onZoomChange, zoom]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable=true]")) return;
      if (!viewportRef.current?.closest(".cap-designer-studio")) return;

      if (event.key === "=" || event.key === "+") {
        event.preventDefault();
        nudgeZoom(ZOOM_STEP);
      } else if (event.key === "-") {
        event.preventDefault();
        nudgeZoom(-ZOOM_STEP);
      } else if (event.key === "0" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        onZoomChange(1);
        setPan({ x: 0, y: 0 });
      } else if (event.key === "1" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        fitToViewport();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [fitToViewport, nudgeZoom, onZoomChange]);

  function startPan(clientX: number, clientY: number) {
    dragRef.current = { startX: clientX, startY: clientY, panX: pan.x, panY: pan.y };
    setIsPanning(true);
  }

  function endPan() {
    dragRef.current = null;
    setIsPanning(false);
  }

  return (
    <main className="cap-designer-panel cap-designer-panel-canvas" aria-label={t(locale, "designer.panelCanvas")}>
      <header className="cap-designer-canvas-bar">
        <div className="cap-designer-canvas-bar-title">
          <strong className="cap-designer-canvas-label">
            {isSticker ? t(locale, "designer.titleSticker") : t(locale, "designer.titleCap")}
          </strong>
          <span className="cap-designer-toolbar-meta">{formatPhysicalSizeLabel(design)}</span>
        </div>
        <div className="cap-designer-canvas-tools">
          <label className="cap-designer-toggle cap-designer-toggle-compact">
            <input type="checkbox" checked={showGuides} onChange={onToggleGuides} />
            <span>{t(locale, "designer.alignmentGrid")}</span>
          </label>
          <label className="cap-designer-toggle cap-designer-toggle-compact">
            <input type="checkbox" checked={showArtboardCard} onChange={onToggleArtboardCard} />
            <span>{t(locale, "designer.artboardCard")}</span>
          </label>
          <div className="cap-designer-canvas-bg-quick" aria-label={t(locale, "designer.canvasQuick")}>
            {CANVAS_BG_MODES.slice(0, 3).map((mode) => (
              <button
                key={mode}
                type="button"
                className={design.canvasBg === mode ? "is-active" : undefined}
                onClick={() => onCanvasBgChange(mode)}
              >
                {t(locale, `designer.canvasBg.${mode}`)}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div
        ref={viewportRef}
        className={`cap-designer-viewport is-${design.canvasBg} ${isPanning ? "is-panning" : ""}`.trim()}
        onPointerDown={(event) => {
          if (event.button !== 0 && event.button !== 1) return;
          const target = event.target as HTMLElement;
          if (target.closest(".cap-designer-zoom-dock")) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          startPan(event.clientX, event.clientY);
        }}
        onPointerMove={(event) => {
          const drag = dragRef.current;
          if (!drag) return;
          setPan({
            x: drag.panX + (event.clientX - drag.startX),
            y: drag.panY + (event.clientY - drag.startY),
          });
        }}
        onPointerUp={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
          endPan();
        }}
        onPointerCancel={endPan}
      >
        <div
          className="cap-designer-viewport-stage"
          style={{ transform: `translate(${pan.x}px, ${pan.y}px)` }}
        >
          <div
            className={`cap-designer-artboard ${isSticker ? "is-sticker" : ""}`.trim()}
            style={{ transform: `scale(${zoom})` }}
          >
            <div className="cap-designer-frame-chip">
              {isSticker ? t(locale, "designer.format.sticker") : t(locale, "designer.format.cap")}
            </div>
            <div
              ref={artboardRef}
              className={`cap-designer-artboard-inner ${showArtboardCard ? "" : "is-plain"}`.trim()}
              style={{ aspectRatio: previewAspectRatio(design) }}
              dangerouslySetInnerHTML={{ __html: previewSvg }}
            />
          </div>
        </div>

        <div
          className="cap-designer-zoom-dock"
          role="toolbar"
          aria-label={t(locale, "designer.zoomToolbar")}
          onPointerDown={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            className="cap-designer-zoom-dock-btn"
            aria-label={t(locale, "designer.zoomOut")}
            onClick={() => nudgeZoom(-ZOOM_STEP)}
          >
            −
          </button>
          <button
            type="button"
            className="cap-designer-zoom-dock-value"
            aria-label={t(locale, "designer.resetZoom")}
            onClick={() => {
              onZoomChange(1);
              setPan({ x: 0, y: 0 });
            }}
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            className="cap-designer-zoom-dock-btn"
            aria-label={t(locale, "designer.zoomIn")}
            onClick={() => nudgeZoom(ZOOM_STEP)}
          >
            +
          </button>
          <span className="cap-designer-zoom-dock-divider" aria-hidden />
          <button type="button" className="cap-designer-zoom-dock-action" onClick={fitToViewport}>
            {t(locale, "designer.fitToScreen")}
          </button>
        </div>

        <p className="cap-designer-canvas-hint">{t(locale, "designer.canvasZoomHint")}</p>
      </div>

      <footer className="cap-designer-canvas-foot">
        <span>{t(locale, "designer.vectorReady")}</span>
        <span>{isSticker ? t(locale, "designer.modeSticker") : t(locale, "designer.modeCap")}</span>
        <span>{t(locale, "designer.vectorOutput")}</span>
      </footer>
    </main>
  );
}
