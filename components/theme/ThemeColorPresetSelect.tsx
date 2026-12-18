"use client";

import { Button } from "@dechasaejara/react";
import { cx } from "@dechasaejara/utils";
import { COLOR_PRESET_LABEL_KEYS, COLOR_PRESET_IDS } from "@/components/theme/constants";
import { useTheme } from "@/components/theme/ThemeContext";
import { COLOR_PRESETS } from "@/lib/theme";
import { t, type Locale } from "@/lib/i18n";

export function ThemeColorPresetSelect({ locale }: { locale: Locale }) {
  const { colorPreset, setColorPreset } = useTheme();

  return (
    <div className="theme-preset-block">
      <p className="theme-preset-heading">{t(locale, "common.theme.colorTheme")}</p>
      <ul className="theme-preset-list">
        {COLOR_PRESET_IDS.map((id) => {
          const colors = COLOR_PRESETS[id];
          const active = id === colorPreset;
          return (
            <li key={id}>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                fullWidth
                className={cx("theme-preset-option", active && "is-active")}
                aria-pressed={active}
                onClick={() => setColorPreset(id)}
              >
                <span className="theme-preset-swatch" aria-hidden>
                  <span style={{ background: colors.primary }} />
                  <span style={{ background: colors.secondary }} />
                  <span style={{ background: colors.accent }} />
                </span>
                {t(locale, COLOR_PRESET_LABEL_KEYS[id])}
              </Button>
            </li>
          );
        })}
        {colorPreset === "custom" ? (
          <li>
            <p className="theme-preset-option is-active" aria-current="true">
              <span className="theme-preset-swatch" aria-hidden>
                <span style={{ background: "var(--primary)" }} />
                <span style={{ background: "var(--secondary)" }} />
                <span style={{ background: "var(--accent)" }} />
              </span>
              {t(locale, "common.theme.custom")}
            </p>
          </li>
        ) : null}
      </ul>
    </div>
  );
}