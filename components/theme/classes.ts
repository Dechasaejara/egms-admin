/** Semantic surface + type + motion classes — tokens live in app/globals.css. */

/** Prefer `Card` / `Surface` from `@/components/ui/Card` over these class strings. */
export const themeSurface = {
  card: "card",
  cardPad: "card",
  interactive: "card card-interactive ui-lift",
  row: "ui-list-row ui-row-hover",
  empty: "card ui-empty-state",
} as const;

export const themeType = {
  pageTitle: "page-header-title",
  sectionTitle: "ui-section-title",
  sectionDesc: "ui-section-desc",
  sectionEyebrow: "ui-section-eyebrow",
  metric: "ui-metric-value",
  link: "ui-link",
  pageMeta: "ui-page-meta",
} as const;

export const themeMotion = {
  lift: "ui-lift",
  press: "ui-press",
  glow: "ui-glow",
  row: "ui-row-hover",
} as const;

export type ThemeTone = "primary" | "success" | "info" | "warn" | "accent";

export function iconTileToneAttrs(tone: ThemeTone = "primary") {
  return tone === "primary" ? {} : ({ "data-tone": tone } as const);
}

export function cx(...parts: Array<string | false | undefined>) {
  return parts.filter(Boolean).join(" ");
}
