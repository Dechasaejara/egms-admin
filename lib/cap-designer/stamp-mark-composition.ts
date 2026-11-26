import type { StampMarkLayout } from "@/lib/cap-designer/stamp-mark-layout";
import type { CapDesignState } from "@/lib/cap-designer/types";

export const STAMP_MARK_COMPOSITIONS = [
  "qr_only",
  "dot_only",
  "side_by_side",
  "merged_qr_dominant",
  "merged_dot_dominant",
] as const;

export type StampMarkComposition = (typeof STAMP_MARK_COMPOSITIONS)[number];

export function stampMarkCompositionLabelKey(composition: StampMarkComposition) {
  return `designer.stampMarkCompositionOptions.${composition}` as const;
}

export function stampMarkCompositionPatch(
  composition: StampMarkComposition,
): Pick<CapDesignState, "showQr" | "showDotCode" | "stampMarkLayout"> {
  switch (composition) {
    case "qr_only":
      return { showQr: true, showDotCode: false, stampMarkLayout: "nested_corner" };
    case "dot_only":
      return { showQr: false, showDotCode: true, stampMarkLayout: "nested_corner" };
    case "side_by_side":
      return { showQr: true, showDotCode: true, stampMarkLayout: "split_equal" };
    case "merged_qr_dominant":
      return { showQr: true, showDotCode: true, stampMarkLayout: "nested_corner" };
    case "merged_dot_dominant":
      return { showQr: true, showDotCode: true, stampMarkLayout: "nested_dot_emphasis" };
    default:
      return { showQr: true, showDotCode: true, stampMarkLayout: "nested_dot_emphasis" };
  }
}

export function inferStampMarkComposition(
  state: Pick<CapDesignState, "showQr" | "showDotCode" | "stampMarkLayout">,
): StampMarkComposition {
  if (state.showQr && !state.showDotCode) return "qr_only";
  if (!state.showQr && state.showDotCode) return "dot_only";
  if (!state.showQr && !state.showDotCode) return "qr_only";

  const layout = state.stampMarkLayout as StampMarkLayout;
  if (layout === "split_equal") return "side_by_side";
  if (layout === "nested_dot_emphasis" || layout === "dot_large") {
    return "merged_dot_dominant";
  }
  return "merged_qr_dominant";
}