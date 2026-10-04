import type { ArtworkFormat, CapDesignState } from "@/lib/cap-designer/types";
import { resolvePhysicalSize } from "@/lib/cap-designer/physical-size";

export const CAP_VIEWBOX = 400;
export const STICKER_WIDTH = 500;
export const STICKER_HEIGHT = 220;

export function artboardSize(format: ArtworkFormat) {
  return format === "sticker"
    ? { width: STICKER_WIDTH, height: STICKER_HEIGHT }
    : { width: CAP_VIEWBOX, height: CAP_VIEWBOX };
}

export function resolveArtworkLayout(state: CapDesignState) {
  const size = artboardSize(state.format);
  const physical = resolvePhysicalSize(state);
  return {
    format: state.format,
    width: size.width,
    height: size.height,
    physical,
  };
}
