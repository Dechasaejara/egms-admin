"use client";

import { useMemo } from "react";
import { FitSelect } from "@/components/ui/FitSelect";
import { DESIGN_STYLE_LABEL_KEYS, DESIGN_STYLES } from "@/components/theme/constants";
import { useTheme } from "@/components/theme/ThemeContext";
import { isDesignStyle } from "@/lib/design-style";
import { t, type Locale } from "@/lib/i18n";

/** Desktop header only — hidden under 56rem (appearance lives in account menu). */
export function HeaderDesignStyleSelect({ locale }: { locale: Locale }) {
  const { designStyle, setDesignStyle } = useTheme();
  const options = useMemo(
    () =>
      DESIGN_STYLES.map((style) => ({
        value: style,
        label: t(locale, DESIGN_STYLE_LABEL_KEYS[style]),
      })),
    [locale],
  );

  return (
    <FitSelect
      value={designStyle}
      options={options}
      searchable={false}
      clearable={false}
      size="sm"
      label={t(locale, "common.theme.designStyle")}
      className="egms-admin-header-select"
      classNames={{
        label: "sr-only",
        root: "egms-admin-header-select-root",
      }}
      placeholder={t(locale, "common.theme.designStyle")}
      onValueChange={(next) => {
        if (!isDesignStyle(next) || next === designStyle) return;
        setDesignStyle(next);
      }}
    />
  );
}
