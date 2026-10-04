export const PRINT_SANS_FONTS = [
  "Inter",
  "Montserrat",
  "Oswald",
  "Cinzel",
  "Space Grotesk",
  "Roboto Condensed",
] as const;

export const PRINT_MONO_FONTS = ["JetBrains Mono", "IBM Plex Mono", "Inter"] as const;

export const PRINT_WEIGHTS = ["400", "600", "700", "800", "900"] as const;

export type PrintFontId = (typeof PRINT_SANS_FONTS)[number] | (typeof PRINT_MONO_FONTS)[number];
export type PrintWeight = (typeof PRINT_WEIGHTS)[number];

const FONT_STACK: Record<string, string> = {
  Inter: "Inter, var(--font-inter), system-ui, sans-serif",
  Montserrat: "Montserrat, Inter, var(--font-inter), sans-serif",
  Oswald: "Oswald, Inter, sans-serif",
  Cinzel: "Cinzel, Georgia, serif",
  "Space Grotesk": "Space Grotesk, Inter, sans-serif",
  "Roboto Condensed": "Roboto Condensed, Inter, sans-serif",
  "JetBrains Mono": "JetBrains Mono, var(--font-mono-code), ui-monospace, monospace",
  "IBM Plex Mono": "IBM Plex Mono, var(--font-mono-code), ui-monospace, monospace",
};

export function printFontStack(font: string) {
  return FONT_STACK[font] ?? `${font}, Inter, sans-serif`;
}

export const PRINT_FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Cinzel:wght@600;800&family=JetBrains+Mono:wght@400;500;700;800&family=Montserrat:wght@400;600;700;800;900&family=Oswald:wght@500;600;700&family=Roboto+Condensed:wght@400;700&family=Space+Grotesk:wght@500;700&display=swap";
