export const colors = {
  primary: "#006B3F",
  primaryDark: "#005532",
  primaryLight: "#00A859",
  accent: "#FFD700",

  error: "#DC2626",
  warning: "#F59E0B",

  foreground: "#111827",
  foregroundMuted: "#6B7280",
  border: "#E5E7EB",
  background: "#eef1ef",
  backgroundCanvas: "#FFFFFF",
} as const;

export type ThemeColors = typeof colors;
