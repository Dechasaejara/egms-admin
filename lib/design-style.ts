export {
  DESIGN_STYLES,
  type DesignStyle,
} from "@dechasaejara/themes";

import type { DesignStyle } from "@dechasaejara/themes";
import { DESIGN_STYLES } from "@dechasaejara/themes";

export const DESIGN_STYLE_COOKIE = "egms_design_style";

export const DEFAULT_DESIGN_STYLE: DesignStyle = "modern";

const DESIGN_STYLE_SET = new Set<string>(DESIGN_STYLES);

export function isDesignStyle(value: string | undefined | null): value is DesignStyle {
  return Boolean(value && DESIGN_STYLE_SET.has(value));
}

export function normalizeDesignStyle(value: string | undefined | null): DesignStyle {
  return isDesignStyle(value) ? value : DEFAULT_DESIGN_STYLE;
}