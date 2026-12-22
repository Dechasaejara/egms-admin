"use client";

import { CapDesignerSlider } from "@/features/designer/components/CapDesignerParts";
import {
  CAP_TUNING_LIMITS,
  capTuningLabelKey,
  clampTuning,
  type CapTuningKey,
} from "@/lib/cap-designer/tuning-fields";
import type { CapTuningGroup } from "@/lib/cap-designer/tuning-fields";
import type { CapDesignState } from "@/lib/cap-designer/types";
import { t, type Locale } from "@/lib/i18n";

export function CapDesignerTuningSliders({
  locale,
  design,
  onPatch,
  group,
  compact = true,
}: {
  locale: Locale;
  design: CapDesignState;
  onPatch: (key: CapTuningKey, value: number) => void;
  group: CapTuningGroup;
  compact?: boolean;
}) {
  return (
    <div className="cap-designer-props">
      {group.keys.map((key) => {
        const limits = CAP_TUNING_LIMITS[key];
        const id = `cap-tuning-${key}`;
        return (
          <div key={key} className="cap-designer-prop">
            <label className="cap-designer-prop-label" htmlFor={id}>
              {t(locale, capTuningLabelKey(key))}
            </label>
            <CapDesignerSlider
              id={id}
              compact={compact}
              value={design[key]}
              min={limits.min}
              max={limits.max}
              step={limits.step}
              decimals={limits.decimals}
              unit={limits.unit}
              onChange={(value) => onPatch(key, clampTuning(key, value))}
            />
          </div>
        );
      })}
    </div>
  );
}
