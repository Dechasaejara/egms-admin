"use client";

import {
  CapDesignerField,
  CapDesignerSelect,
  CapDesignerTextInput,
} from "@/features/designer/components/CapDesignerParts";
import {
  CAP_DIAMETER_PRESET_IDS,
  STICKER_SIZE_PRESET_IDS,
  clampCapDiameterMm,
  clampStickerHeightMm,
  clampStickerWidthMm,
  patchCapDiameterPreset,
  patchStickerSizePreset,
  type CapDiameterPresetId,
  type StickerSizePresetId,
} from "@/lib/cap-designer/physical-size";
import type { CapDesignState } from "@/lib/cap-designer/types";
import { t, type Locale } from "@/lib/i18n";

export function CapDesignerPhysicalSizeControls({
  locale,
  design,
  compact = false,
  onMerge,
}: {
  locale: Locale;
  design: CapDesignState;
  compact?: boolean;
  onMerge: (patch: Partial<CapDesignState>) => void;
}) {
  const capPresetOptions = CAP_DIAMETER_PRESET_IDS.map((id) => ({
    value: id,
    label:
      id === "custom"
        ? t(locale, "designer.sizeCustom")
        : t(locale, `designer.capDiameterPreset.${id}`),
  }));

  const stickerPresetOptions = STICKER_SIZE_PRESET_IDS.map((id) => ({
    value: id,
    label:
      id === "custom"
        ? t(locale, "designer.sizeCustom")
        : t(locale, `designer.stickerSizePreset.${id}`),
  }));

  const activeBlock =
    design.format === "cap" ? (
      <div className={compact ? "cap-designer-size-block is-active" : "cap-designer-size-block is-active"}>
        {!compact ? (
          <p className="cap-designer-size-heading">{t(locale, "designer.capSizeTitle")}</p>
        ) : null}
        <CapDesignerField label={compact ? t(locale, "designer.capSizeShort") : t(locale, "designer.capDiameterLabel")}>
            <CapDesignerSelect
              locale={locale}
            value={design.capDiameterPreset}
            onChange={(value) => onMerge(patchCapDiameterPreset(value as CapDiameterPresetId))}
            options={capPresetOptions}
          />
        </CapDesignerField>
        {design.capDiameterPreset === "custom" ? (
          <CapDesignerField label={t(locale, "designer.diameterMm")}>
            <CapDesignerTextInput
              value={String(design.capDiameterMm)}
              inputMode="decimal"
              onChange={(value) => {
                const parsed = Number(value.replace(",", "."));
                if (Number.isNaN(parsed)) return;
                onMerge({
                  capDiameterPreset: "custom",
                  capDiameterMm: clampCapDiameterMm(parsed),
                });
              }}
            />
          </CapDesignerField>
        ) : null}
      </div>
    ) : (
      <div className="cap-designer-size-block is-active">
        {!compact ? (
          <p className="cap-designer-size-heading">{t(locale, "designer.stickerSizeTitle")}</p>
        ) : null}
        <CapDesignerField label={compact ? t(locale, "designer.stickerSizeShort") : t(locale, "designer.stickerSizeLabel")}>
            <CapDesignerSelect
              locale={locale}
            value={design.stickerSizePreset}
            onChange={(value) => onMerge(patchStickerSizePreset(value as StickerSizePresetId))}
            options={stickerPresetOptions}
          />
        </CapDesignerField>
        {design.stickerSizePreset === "custom" ? (
          <div className="cap-designer-control-row">
            <CapDesignerField label={t(locale, "designer.widthMm")}>
              <CapDesignerTextInput
                value={String(design.stickerWidthMm)}
                inputMode="decimal"
                onChange={(value) => {
                  const parsed = Number(value.replace(",", "."));
                  if (Number.isNaN(parsed)) return;
                  onMerge({
                    stickerSizePreset: "custom",
                    stickerWidthMm: clampStickerWidthMm(parsed),
                  });
                }}
              />
            </CapDesignerField>
            <CapDesignerField label={t(locale, "designer.heightMm")}>
              <CapDesignerTextInput
                value={String(design.stickerHeightMm)}
                inputMode="decimal"
                onChange={(value) => {
                  const parsed = Number(value.replace(",", "."));
                  if (Number.isNaN(parsed)) return;
                  onMerge({
                    stickerSizePreset: "custom",
                    stickerHeightMm: clampStickerHeightMm(parsed),
                  });
                }}
              />
            </CapDesignerField>
          </div>
        ) : null}
      </div>
    );

  if (compact) {
    return <div className="cap-designer-size-compact">{activeBlock}</div>;
  }

  return (
    <div className="cap-designer-size-stack">
      <div className={`cap-designer-size-block ${design.format === "cap" ? "is-active" : "is-muted"}`}>
        <p className="cap-designer-size-heading">{t(locale, "designer.capSizeTitle")}</p>
        <CapDesignerField label={t(locale, "designer.capDiameterLabel")}>
            <CapDesignerSelect
              locale={locale}
            value={design.capDiameterPreset}
            disabled={design.format !== "cap"}
            onChange={(value) => onMerge(patchCapDiameterPreset(value as CapDiameterPresetId))}
            options={capPresetOptions}
          />
        </CapDesignerField>
        {design.capDiameterPreset === "custom" ? (
          <CapDesignerField label={t(locale, "designer.diameterMm")}>
            <CapDesignerTextInput
              value={String(design.capDiameterMm)}
              inputMode="decimal"
              disabled={design.format !== "cap"}
              onChange={(value) => {
                const parsed = Number(value.replace(",", "."));
                if (Number.isNaN(parsed)) return;
                onMerge({
                  capDiameterPreset: "custom",
                  capDiameterMm: clampCapDiameterMm(parsed),
                });
              }}
            />
          </CapDesignerField>
        ) : null}
      </div>

      <div className={`cap-designer-size-block ${design.format === "sticker" ? "is-active" : "is-muted"}`}>
        <p className="cap-designer-size-heading">{t(locale, "designer.stickerSizeTitle")}</p>
        <CapDesignerField label={t(locale, "designer.stickerSizeLabel")}>
            <CapDesignerSelect
              locale={locale}
            value={design.stickerSizePreset}
            disabled={design.format !== "sticker"}
            onChange={(value) => onMerge(patchStickerSizePreset(value as StickerSizePresetId))}
            options={stickerPresetOptions}
          />
        </CapDesignerField>
        {design.stickerSizePreset === "custom" ? (
          <div className="cap-designer-control-row">
            <CapDesignerField label={t(locale, "designer.widthMm")}>
              <CapDesignerTextInput
                value={String(design.stickerWidthMm)}
                inputMode="decimal"
                disabled={design.format !== "sticker"}
                onChange={(value) => {
                  const parsed = Number(value.replace(",", "."));
                  if (Number.isNaN(parsed)) return;
                  onMerge({
                    stickerSizePreset: "custom",
                    stickerWidthMm: clampStickerWidthMm(parsed),
                  });
                }}
              />
            </CapDesignerField>
            <CapDesignerField label={t(locale, "designer.heightMm")}>
              <CapDesignerTextInput
                value={String(design.stickerHeightMm)}
                inputMode="decimal"
                disabled={design.format !== "sticker"}
                onChange={(value) => {
                  const parsed = Number(value.replace(",", "."));
                  if (Number.isNaN(parsed)) return;
                  onMerge({
                    stickerSizePreset: "custom",
                    stickerHeightMm: clampStickerHeightMm(parsed),
                  });
                }}
              />
            </CapDesignerField>
          </div>
        ) : null}
      </div>
    </div>
  );
}
