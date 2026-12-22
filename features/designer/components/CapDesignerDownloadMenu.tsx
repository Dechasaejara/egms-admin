"use client";

import { useEffect, useRef, useState } from "react";
import { CapDesignerSvgExportModal } from "@/features/designer/components/CapDesignerSvgExportModal";
import { Button } from "@/components/ui/Button";
import { capDesignDataJson } from "@/lib/cap-designer/export-json";
import type { CapDesignRegistryContext } from "@/lib/cap-designer/registry";
import { capFileSlug, capPrintSpecJson, downloadCapPng, downloadTextFile } from "@/lib/cap-designer/svg";
import type { CapDesignState } from "@/lib/cap-designer/types";
import { t, type Locale } from "@/lib/i18n";

export function CapDesignerDownloadMenu({
  locale,
  design,
  registryContext,
  includePreviewCard,
  onNotify,
  onError,
}: {
  locale: Locale;
  design: CapDesignState;
  registryContext: CapDesignRegistryContext;
  includePreviewCard: boolean;
  onNotify: (
    key: "designer.toastSvg" | "designer.toastPng" | "designer.toastSpec" | "designer.toastDataJson",
  ) => void;
  onError: () => void;
}) {
  const exportOptions = { includePreviewCard };
  const [open, setOpen] = useState(false);
  const [svgExportOpen, setSvgExportOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function closeAnd(run: () => void) {
    setOpen(false);
    run();
  }

  return (
    <div className="cap-designer-download-menu" ref={rootRef}>
      <Button
        variant="primary"
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}
      >
        {t(locale, "designer.downloadMenu")}
      </Button>
      {open ? (
        <div className="cap-designer-download-panel" role="menu">
          <button
            type="button"
            role="menuitem"
            className="cap-designer-download-item"
            onClick={() =>
              closeAnd(() => {
                setSvgExportOpen(true);
              })
            }
          >
            {t(locale, "designer.downloadSvg")}
          </button>
          <button
            type="button"
            role="menuitem"
            className="cap-designer-download-item"
            onClick={() =>
              closeAnd(() => {
                void downloadCapPng(design, exportOptions)
                  .then(() => onNotify("designer.toastPng"))
                  .catch(onError);
              })
            }
          >
            {t(locale, "designer.downloadPng")}
          </button>
          <button
            type="button"
            role="menuitem"
            className="cap-designer-download-item"
            onClick={() =>
              closeAnd(() => {
                downloadTextFile(
                  `${capFileSlug(design)}-design-data.json`,
                  capDesignDataJson(design, registryContext),
                  "application/json",
                );
                onNotify("designer.toastDataJson");
              })
            }
          >
            {t(locale, "designer.downloadDataJson")}
          </button>
          <button
            type="button"
            role="menuitem"
            className="cap-designer-download-item"
            onClick={() =>
              closeAnd(() => {
                downloadTextFile("artwork-print-spec.json", capPrintSpecJson(design, registryContext), "application/json");
                onNotify("designer.toastSpec");
              })
            }
          >
            {t(locale, "designer.downloadSpec")}
          </button>
        </div>
      ) : null}
      <CapDesignerSvgExportModal
        locale={locale}
        open={svgExportOpen}
        onClose={() => setSvgExportOpen(false)}
        design={design}
        includePreviewCard={includePreviewCard}
        onDownloaded={() => onNotify("designer.toastSvg")}
      />
    </div>
  );
}
