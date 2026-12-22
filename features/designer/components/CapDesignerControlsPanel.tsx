"use client";

import type { ReactNode } from "react";
import {
  CapDesignerColorField,
  CapDesignerField,
  CapDesignerSelect,
  CapDesignerTextInput,
  CapDesignerToggle,
} from "@/features/designer/components/CapDesignerParts";
import { CapDesignerPhysicalSizeControls } from "@/features/designer/components/CapDesignerPhysicalSizeControls";
import { CapDesignerLogoImageField } from "@/features/designer/components/CapDesignerLogoImageField";
import { CapDesignerTuningSliders } from "@/features/designer/components/CapDesignerTuningSliders";
import { PRINT_MONO_FONTS, PRINT_SANS_FONTS, PRINT_WEIGHTS } from "@/lib/cap-designer/print-fonts";
import { CANVAS_BG_MODES, STAMP_PAPER_PRESETS } from "@/lib/cap-designer/print-tokens";
import type { CapTuningKey } from "@/lib/cap-designer/tuning-fields";
import {
  STAMP_MARK_COMPOSITIONS,
  inferStampMarkComposition,
  stampMarkCompositionLabelKey,
  stampMarkCompositionPatch,
  type StampMarkComposition,
} from "@/lib/cap-designer/stamp-mark-composition";
import { layerDef, type CapDesignerLayerId } from "@/lib/cap-designer/layers";
import {
  MOR_LOGO_PRESETS,
  PROD_LOGO_PRESETS,
  type CapDesignState,
  type MorLogoPreset,
  type ProdLogoPreset,
} from "@/lib/cap-designer/types";
import { Card } from "@/components/ui/Card";
import { t, type Locale } from "@/lib/i18n";

function fontOptions(fonts: readonly string[], locale: Locale) {
  return fonts.map((font) => ({
    value: font,
    label: t(locale, `designer.font.${font}`),
  }));
}

function weightOptions(locale: Locale) {
  return PRINT_WEIGHTS.map((weight) => ({
    value: weight,
    label: t(locale, `designer.weight.${weight}`),
  }));
}

function ControlCard({
  title,
  meta,
  toggle,
  children,
}: {
  title: string;
  meta?: string;
  toggle?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card className="cap-designer-control-card">
      <header className="cap-designer-control-head">
        <h3>{title}</h3>
        <div className="cap-designer-control-meta">
          {toggle}
          {meta ? <span>{meta}</span> : null}
        </div>
      </header>
      {children}
    </Card>
  );
}

export type DesignerDotMarkStatus = "idle" | "loading" | "ready" | "missing" | "error";

export function CapDesignerInspectorPanel({
  locale,
  design,
  selectedLayer,
  organizationSelected,
  dotMarkStatus,
  dotMarkMessage,
  selectedStampId,
  stampPickerStamps,
  onPatch,
  onMergeDesign,
  onPatchTuning,
  onApplyLogoImage,
  onClearLogoImage,
  onLogoImageError,
}: {
  // selectedStampId + stampPickerStamps: show the same UID as the stamp ID search
  locale: Locale;
  design: CapDesignState;
  selectedLayer: CapDesignerLayerId;
  organizationSelected: boolean;
  dotMarkStatus: DesignerDotMarkStatus;
  dotMarkMessage: string;
  selectedStampId: string;
  stampPickerStamps: import("@/lib/api/types").Stamp[];
  onPatch: <K extends keyof CapDesignState>(key: K, value: CapDesignState[K]) => void;
  onMergeDesign: (patch: Partial<CapDesignState>) => void;
  onPatchTuning: (key: CapTuningKey, value: number) => void;
  onApplyLogoImage: (dataUrl: string, target: "morLogoDataUrl" | "companyLogoDataUrl") => void;
  onClearLogoImage: (target: "morLogoDataUrl" | "companyLogoDataUrl") => void;
  onLogoImageError: () => void;
}) {
  const pickerStampUid =
    stampPickerStamps.find((row) => row.id === selectedStampId)?.uid?.trim() ?? "";
  const displayStampUid = pickerStampUid || design.stampUid.trim() || "—";
  const isCap = design.format === "cap";
  const paperId =
    STAMP_PAPER_PRESETS.find((item) => item.color === design.stampBgColor)?.id ?? "white";
  const layer = layerDef(selectedLayer);

  return (
    <aside className="cap-designer-panel cap-designer-panel-inspector" aria-label={t(locale, "designer.panelInspector")}>
      <header className="cap-designer-panel-head">
        <h2>{t(locale, "designer.panelInspector")}</h2>
        <p className="cap-designer-inspector-layer">{t(locale, layer.labelKey)}</p>
      </header>

      <div className="cap-designer-inspector-scroll">
        {organizationSelected && selectedLayer === "document" ? (
          <p className="cap-designer-inspector-hint">{t(locale, "designer.registryHint")}</p>
        ) : null}

        {selectedLayer === "document" ? (
          <>
            <ControlCard title={t(locale, "designer.physicalSizeCard")} meta={t(locale, "designer.physicalSizeMeta")}>
              <CapDesignerPhysicalSizeControls locale={locale} design={design} onMerge={onMergeDesign} />
            </ControlCard>

            <ControlCard title={t(locale, "designer.canvasController")} meta={t(locale, "designer.environment")}>
          <CapDesignerField label={t(locale, "designer.canvasPreset")}>
            <CapDesignerSelect
              locale={locale}
              value={design.canvasBg}
              onChange={(value) => onPatch("canvasBg", value as CapDesignState["canvasBg"])}
              options={CANVAS_BG_MODES.map((mode) => ({
                value: mode,
                label: t(locale, `designer.canvasBg.${mode}`),
              }))}
            />
          </CapDesignerField>
          <div className="cap-designer-control-row">
            <CapDesignerField label={t(locale, "designer.stampSubstrate")}>
              <CapDesignerColorField
                value={design.stampBgColor}
                onChange={(value) => onPatch("stampBgColor", value)}
              />
            </CapDesignerField>
            <CapDesignerField label={t(locale, "designer.paperPreset")}>
              <CapDesignerSelect
              locale={locale}
                value={paperId}
                onChange={(value) => {
                  const paper = STAMP_PAPER_PRESETS.find((item) => item.id === value);
                  if (paper) {
                    onPatch("stampBgColor", paper.color);
                    onPatch("stampBgTransparent", false);
                  }
                }}
                options={STAMP_PAPER_PRESETS.map((paper) => ({
                  value: paper.id,
                  label: t(locale, `designer.paper.${paper.id}`),
                }))}
              />
            </CapDesignerField>
          </div>
          <CapDesignerToggle
            label={t(locale, "designer.transparentFill")}
            checked={design.stampBgTransparent}
            onChange={(checked) => onPatch("stampBgTransparent", checked)}
          />
        </ControlCard>

        <ControlCard title={t(locale, "designer.globalPrint")}>
          <div className="cap-designer-control-row">
            <CapDesignerField label={t(locale, "designer.inkColor")}>
              <CapDesignerColorField value={design.inkColor} onChange={(value) => onPatch("inkColor", value)} />
            </CapDesignerField>
          </div>
          <CapDesignerTuningSliders
            locale={locale}
            design={design}
            onPatch={onPatchTuning}
            group={{ titleKey: "designer.globalPrint", keys: ["strokeWidth"] }}
          />
        </ControlCard>

            {!isCap ? (
              <ControlCard title={t(locale, "designer.stickerGeometry")}>
                <CapDesignerTuningSliders
                  locale={locale}
                  design={design}
                  onPatch={onPatchTuning}
                  group={{ titleKey: "designer.stickerGeometry", keys: ["stickerRadius", "stickerSplit"] }}
                />
              </ControlCard>
            ) : null}
          </>
        ) : null}

        {selectedLayer === "company" ? (
        <ControlCard
          title={t(locale, "designer.companyCard")}
          meta={isCap ? t(locale, "designer.placementArc") : t(locale, "designer.placementHeader")}
          toggle={
            <CapDesignerToggle
              label={t(locale, "designer.toggleOn")}
              checked={design.showCompanyName}
              onChange={(checked) => onPatch("showCompanyName", checked)}
            />
          }
        >
          <CapDesignerField label={t(locale, "designer.textString")}>
            <CapDesignerTextInput
              value={design.companyName}
              maxLength={36}
              onChange={(value) => onPatch("companyName", value)}
            />
          </CapDesignerField>
          <div className="cap-designer-control-row">
            <CapDesignerField label={t(locale, "designer.fontFamily")}>
              <CapDesignerSelect
              locale={locale}
                value={design.companyFont}
                onChange={(value) => onPatch("companyFont", value)}
                options={fontOptions(PRINT_SANS_FONTS, locale)}
              />
            </CapDesignerField>
            <CapDesignerField label={t(locale, "designer.fontWeight")}>
              <CapDesignerSelect
              locale={locale}
                value={design.companyWeight}
                onChange={(value) => onPatch("companyWeight", value)}
                options={weightOptions(locale)}
              />
            </CapDesignerField>
          </div>
          <CapDesignerTuningSliders
            locale={locale}
            design={design}
            onPatch={onPatchTuning}
            group={{
              titleKey: "designer.companyCard",
              keys: isCap
                ? ["companyNameSize", "companySpacing", "companyRadius"]
                : ["companyNameSize", "companySpacing"],
            }}
          />
        </ControlCard>
        ) : null}

        {selectedLayer === "authority" ? (
        <ControlCard
          title={t(locale, "designer.ministryCard")}
          meta={isCap ? t(locale, "designer.placementArc") : t(locale, "designer.placementHeader")}
          toggle={
            <CapDesignerToggle
              label={t(locale, "designer.toggleOn")}
              checked={design.showAuthority}
              onChange={(checked) => onPatch("showAuthority", checked)}
            />
          }
        >
          <CapDesignerField label={t(locale, "designer.textString")}>
            <CapDesignerTextInput
              value={design.authorityName}
              maxLength={40}
              onChange={(value) => onPatch("authorityName", value)}
            />
          </CapDesignerField>
          <div className="cap-designer-control-row">
            <CapDesignerField label={t(locale, "designer.fontFamily")}>
              <CapDesignerSelect
              locale={locale}
                value={design.authorityFont}
                onChange={(value) => onPatch("authorityFont", value)}
                options={fontOptions(PRINT_SANS_FONTS, locale)}
              />
            </CapDesignerField>
            <CapDesignerField label={t(locale, "designer.fontWeight")}>
              <CapDesignerSelect
              locale={locale}
                value={design.authorityWeight}
                onChange={(value) => onPatch("authorityWeight", value)}
                options={weightOptions(locale)}
              />
            </CapDesignerField>
          </div>
          <CapDesignerTuningSliders
            locale={locale}
            design={design}
            onPatch={onPatchTuning}
            group={{
              titleKey: "designer.ministryCard",
              keys: isCap
                ? ["authoritySize", "authoritySpacing", "authorityRadius"]
                : ["authoritySize", "authoritySpacing"],
            }}
          />
        </ControlCard>
        ) : null}

        {selectedLayer === "product" ? (
        <ControlCard
          title={t(locale, "designer.productExpireCard")}
          toggle={
            <CapDesignerToggle
              label={t(locale, "designer.toggleOn")}
              checked={design.showProductName}
              onChange={(checked) => onPatch("showProductName", checked)}
            />
          }
        >
          <CapDesignerField label={t(locale, "designer.productName")}>
            <CapDesignerTextInput
              value={design.productName}
              maxLength={32}
              onChange={(value) => onPatch("productName", value)}
            />
          </CapDesignerField>
          <div className="cap-designer-control-row">
            <CapDesignerField label={t(locale, "designer.fontFamily")}>
              <CapDesignerSelect
              locale={locale}
                value={design.productFont}
                onChange={(value) => onPatch("productFont", value)}
                options={fontOptions(["Inter", "Space Grotesk", "Roboto Condensed"], locale)}
              />
            </CapDesignerField>
            <CapDesignerField label={t(locale, "designer.fontWeight")}>
              <CapDesignerSelect
              locale={locale}
                value={design.productWeight}
                onChange={(value) => onPatch("productWeight", value)}
                options={weightOptions(locale)}
              />
            </CapDesignerField>
          </div>
          <CapDesignerTuningSliders
            locale={locale}
            design={design}
            onPatch={onPatchTuning}
            group={{ titleKey: "designer.productExpireCard", keys: ["productNameSize", "productOffsetY"] }}
          />
        </ControlCard>
        ) : null}

        {selectedLayer === "expiry" ? (
        <ControlCard
          title={t(locale, "designer.productExpireCard")}
          toggle={
            <CapDesignerToggle
              label={t(locale, "designer.toggleOn")}
              checked={design.showExpiry}
              onChange={(checked) => onPatch("showExpiry", checked)}
            />
          }
        >
          <CapDesignerField label={t(locale, "designer.expiryDate")}>
            <CapDesignerTextInput
              value={design.expiryDate}
              maxLength={24}
              onChange={(value) => onPatch("expiryDate", value)}
            />
          </CapDesignerField>
          <CapDesignerTuningSliders
            locale={locale}
            design={design}
            onPatch={onPatchTuning}
            group={{ titleKey: "designer.productExpireCard", keys: ["expirySize", "expiryOffsetY"] }}
          />
        </ControlCard>
        ) : null}

        {selectedLayer === "stamp" ? (
        <ControlCard
          title={t(locale, "designer.qrDotCard")}
          toggle={
            <CapDesignerToggle
              label={t(locale, "designer.showUiId")}
              checked={design.showUiId}
              onChange={(checked) => onPatch("showUiId", checked)}
            />
          }
        >
          <p className="cap-designer-inspector-hint">{t(locale, "designer.stampIdentityHint")}</p>
          <CapDesignerField label={t(locale, "designer.stampMarkComposition")}>
            <CapDesignerSelect
              locale={locale}
              value={inferStampMarkComposition(design)}
              onChange={(value) =>
                onMergeDesign(stampMarkCompositionPatch(value as StampMarkComposition))
              }
              options={STAMP_MARK_COMPOSITIONS.map((composition) => ({
                value: composition,
                label: t(locale, stampMarkCompositionLabelKey(composition)),
              }))}
            />
          </CapDesignerField>
          <div className="cap-designer-stamp-identity-readout">
            <dt className="cap-designer-stamp-identity-label">
              {t(locale, "designer.stampIdentityValue")}
            </dt>
            <dd className="cap-designer-stamp-identity-mono">{displayStampUid}</dd>
            <dd className="cap-designer-stamp-identity-derived">
              {t(locale, "designer.stampIdentityDerived", {
                uiId: design.uiId || "—",
                dotCode: design.dotCode || "—",
              })}
            </dd>
          </div>
          <p
            className={`cap-designer-inspector-hint${dotMarkStatus === "loading" ? " is-loading" : ""}`}
            role="status"
            aria-live="polite"
          >
            {!pickerStampUid && !design.stampUid.trim()
              ? t(locale, "designer.dotMarkPickStamp")
              : dotMarkStatus === "loading"
                ? t(locale, "designer.dotMarkLoading")
                : dotMarkStatus === "ready"
                  ? t(locale, "designer.dotMarkReady", {
                      pitch: String(design.dotMarkPitchMm),
                    })
                  : dotMarkStatus === "missing" || dotMarkStatus === "error"
                    ? dotMarkMessage || t(locale, "designer.dotMarkMissing")
                    : t(locale, "designer.dotMarkHint")}
          </p>
          <CapDesignerTuningSliders
            locale={locale}
            design={design}
            onPatch={onPatchTuning}
            group={{ titleKey: "designer.securityCard", keys: ["qrSize", "qrOffsetY"] }}
          />
          <div className="cap-designer-control-row">
            <CapDesignerField label={t(locale, "designer.fontFamily")}>
              <CapDesignerSelect
              locale={locale}
                value={design.uiIdFont}
                onChange={(value) => onPatch("uiIdFont", value)}
                options={fontOptions(PRINT_MONO_FONTS, locale)}
              />
            </CapDesignerField>
            <CapDesignerField label={t(locale, "designer.fontWeight")}>
              <CapDesignerSelect
              locale={locale}
                value={design.uiIdWeight}
                onChange={(value) => onPatch("uiIdWeight", value)}
                options={weightOptions(locale)}
              />
            </CapDesignerField>
          </div>
          <CapDesignerTuningSliders
            locale={locale}
            design={design}
            onPatch={onPatchTuning}
            group={{ titleKey: "designer.securityCard", keys: ["uiIdSize", "uiIdOffsetY"] }}
          />
        </ControlCard>
        ) : null}

        {selectedLayer === "morLogo" ? (
        <ControlCard
          title={t(locale, "designer.logosCard")}
          toggle={
            <CapDesignerToggle
              label={t(locale, "designer.toggleOn")}
              checked={design.showMorLogo}
              onChange={(checked) => onPatch("showMorLogo", checked)}
            />
          }
        >
          <CapDesignerField label={t(locale, "designer.morLogo")}>
            <CapDesignerSelect
              locale={locale}
              value={design.morLogoPreset}
              onChange={(value) => onPatch("morLogoPreset", value as MorLogoPreset)}
              options={MOR_LOGO_PRESETS.map((preset) => ({
                value: preset,
                label: t(locale, `designer.logoPreset.${preset}`),
              }))}
            />
          </CapDesignerField>
          <CapDesignerLogoImageField
            locale={locale}
            hasImage={Boolean(design.morLogoDataUrl.trim())}
            onApply={(url) => onApplyLogoImage(url, "morLogoDataUrl")}
            onClear={() => onClearLogoImage("morLogoDataUrl")}
            onError={onLogoImageError}
          />
          <CapDesignerTuningSliders
            locale={locale}
            design={design}
            onPatch={onPatchTuning}
            group={{ titleKey: "designer.logosCard", keys: ["morLogoScale"] }}
          />
        </ControlCard>
        ) : null}

        {selectedLayer === "companyLogo" ? (
        <ControlCard
          title={t(locale, "designer.logosCard")}
          toggle={
            <CapDesignerToggle
              label={t(locale, "designer.toggleOn")}
              checked={design.showCompanyLogo}
              onChange={(checked) => onPatch("showCompanyLogo", checked)}
            />
          }
        >
          <CapDesignerField label={t(locale, "designer.prodLogo")}>
            <CapDesignerSelect
              locale={locale}
              value={design.companyLogoPreset}
              onChange={(value) => onPatch("companyLogoPreset", value as ProdLogoPreset)}
              options={PROD_LOGO_PRESETS.map((preset) => ({
                value: preset,
                label: t(locale, `designer.logoPreset.${preset}`),
              }))}
            />
          </CapDesignerField>
          <CapDesignerLogoImageField
            locale={locale}
            hasImage={Boolean(design.companyLogoDataUrl.trim())}
            onApply={(url) => onApplyLogoImage(url, "companyLogoDataUrl")}
            onClear={() => onClearLogoImage("companyLogoDataUrl")}
            onError={onLogoImageError}
          />
          <CapDesignerTuningSliders
            locale={locale}
            design={design}
            onPatch={onPatchTuning}
            group={{ titleKey: "designer.logosCard", keys: ["companyLogoScale"] }}
          />
        </ControlCard>
        ) : null}
      </div>

      <footer className="cap-designer-controls-foot">
        <span className="badge">{t(locale, "designer.engineBadge")}</span>
      </footer>
    </aside>
  );
}
