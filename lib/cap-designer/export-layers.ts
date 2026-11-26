import type { CapDesignState } from "@/lib/cap-designer/types";

/** Modal-local include flags for print SVG export (not persisted on the design). */
export type CapExportLayers = {
  includeRings: boolean;
  includeSidePanels: boolean;
  includeCompanyName: boolean;
  includeAuthority: boolean;
  includeStampMark: boolean;
  /** Outer mark box + nested pad rects (laser should leave these off). */
  includeMarkFrame: boolean;
  includeUiId: boolean;
  includeProductName: boolean;
  includeExpiry: boolean;
  /** Sticker outer frame + split lines (cap ignores). */
  includeStickerFrame: boolean;
};

export function defaultCapExportLayers(state: CapDesignState): CapExportLayers {
  return {
    includeRings: true,
    includeSidePanels: true,
    includeCompanyName: state.showCompanyName,
    includeAuthority: state.showAuthority,
    includeStampMark: true,
    includeMarkFrame: true,
    includeUiId: state.showUiId,
    includeProductName: state.showProductName,
    includeExpiry: state.showExpiry,
    includeStickerFrame: true,
  };
}

/** Rings/panels/frames/arc text off — QR/dot paths (+ optional captions) for laser. */
export function laserMarkExportLayers(state: CapDesignState): CapExportLayers {
  return {
    ...defaultCapExportLayers(state),
    includeRings: false,
    includeSidePanels: false,
    includeCompanyName: false,
    includeAuthority: false,
    includeStampMark: true,
    includeMarkFrame: false,
    includeStickerFrame: false,
  };
}
