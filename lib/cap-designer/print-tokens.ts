export const PRINT_INK_PRESETS = [
  { id: "midnight", color: "#0f172a" },
  { id: "ocean", color: "#0369a1" },
  { id: "tobacco", color: "#881337" },
  { id: "pharma", color: "#047857" },
] as const;

export const STAMP_PAPER_PRESETS = [
  { id: "white", color: "#ffffff" },
  { id: "offWhite", color: "#f8fafc" },
  { id: "silver", color: "#e2e8f0" },
  { id: "yellow", color: "#fef08a" },
  { id: "kraft", color: "#d4b483" },
  { id: "gold", color: "#fbbf24" },
] as const;

export const CANVAS_BG_MODES = [
  "light",
  "dark",
  "checker",
  "blueprint",
  "cap_mockup",
  "glass_mockup",
] as const;

export type CanvasBgMode = (typeof CANVAS_BG_MODES)[number];
export type PrintInkPresetId = (typeof PRINT_INK_PRESETS)[number]["id"];
export type StampPaperPresetId = (typeof STAMP_PAPER_PRESETS)[number]["id"];

export const DEFAULT_INK_COLOR = PRINT_INK_PRESETS[0].color;
export const DEFAULT_STAMP_BG = STAMP_PAPER_PRESETS[0].color;

export const GUIDE_STROKE = "var(--primary)";
