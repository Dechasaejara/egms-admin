"use client";

import { useRef, useState, type ReactNode } from "react";
import { Dropdown, type DropdownOption } from "@/components/ui/Dropdown";
import { PageSection } from "@dechasaejara/react";
import { SwitchField } from "@/components/ui/SwitchField";
import { t, type Locale } from "@/lib/i18n";
import type { ArtworkFormat, CapDesignState } from "@/lib/cap-designer/types";
import {
  CAP_TUNING_LIMITS,
  capTuningLabelKey,
  clampTuning,
  type CapTuningKey,
  type CapTuningGroup,
} from "@/lib/cap-designer/tuning-fields";
import { readLogoImageFile, readLogoImageFromClipboard } from "@/lib/cap-designer/logo-image";
import { CAP_DESIGNER_LAYERS, type CapDesignerLayerId } from "@/lib/cap-designer/layers";
import { Button } from "@/components/ui/Button";

export function CapDesignerSection({
  step,
  title,
  children,
}: {
  step?: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <PageSection
      title={title}
      className="cap-designer-block"
      actions={step ? <span className="label">{step}</span> : undefined}
    >
      {children}
    </PageSection>
  );
}

export function CapDesignerField({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="mb-4">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="label">{label}</span>
        {hint ? <span className="text-xs text-ink-soft">{hint}</span> : null}
      </div>
      {children}
    </div>
  );
}

export function CapDesignerTextInput({
  value,
  maxLength = 64,
  inputMode,
  disabled,
  readOnly,
  onChange,
}: {
  value: string;
  maxLength?: number;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  disabled?: boolean;
  readOnly?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <input
      className="field"
      value={value}
      maxLength={maxLength}
      inputMode={inputMode}
      disabled={disabled}
      readOnly={readOnly}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

export function CapDesignerSlider({
  id,
  value,
  min,
  max,
  step,
  decimals = 0,
  unit,
  compact = false,
  onChange,
}: {
  id: string;
  value: number;
  min: number;
  max: number;
  step: number;
  decimals?: number;
  unit?: string;
  compact?: boolean;
  onChange: (value: number) => void;
}) {
  const factor = 10 ** decimals;
  const snap = (raw: number) => Math.round(raw * factor) / factor;
  const clamp = (raw: number) => snap(Math.min(max, Math.max(min, raw)));

  return (
    <div className={`cap-designer-slider ${compact ? "is-compact" : ""}`.trim()}>
      {compact ? null : (
        <div className="cap-designer-slider-bounds" aria-hidden>
          <span>
            {min}
            {unit ? ` ${unit}` : ""}
          </span>
          <span>
            {max}
            {unit ? ` ${unit}` : ""}
          </span>
        </div>
      )}
      <div className="cap-designer-slider-row">
        <input
          id={id}
          type="range"
          className="cap-designer-slider-range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          onChange={(event) => onChange(clamp(Number(event.target.value)))}
        />
        <input
          type="number"
          className="field cap-designer-slider-number"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-labelledby={id}
          onChange={(event) => {
            const next = event.target.valueAsNumber;
            if (Number.isFinite(next)) onChange(clamp(next));
          }}
        />
      </div>
    </div>
  );
}

/** @deprecated use CapDesignerSlider */
export function CapDesignerRange(props: {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  formatValue?: (value: number) => string;
}) {
  return (
    <CapDesignerSlider
      id="cap-designer-range-legacy"
      value={props.value}
      min={props.min}
      max={props.max}
      step={props.step}
      onChange={props.onChange}
    />
  );
}

export function CapDesignerToggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <SwitchField
      className="cap-designer-toggle"
      label={label}
      checked={checked}
      onCheckedChange={onChange}
    />
  );
}

export function CapDesignerSelect({
  locale,
  value,
  onChange,
  options,
  disabled,
  searchable,
}: {
  locale: Locale;
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  disabled?: boolean;
  searchable?: boolean;
}) {
  return (
    <Dropdown
      locale={locale}
      value={value}
      onValueChange={onChange}
      options={options}
      disabled={disabled}
      required
      clearable={false}
      searchable={searchable ?? options.length > 6}
    />
  );
}

export function CapDesignerColorField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="cap-designer-color">
      <input type="color" value={value} onChange={(event) => onChange(event.target.value)} />
      <span>{value}</span>
    </label>
  );
}

export function CapDesignerSegment<T extends string>({
  options,
  value,
  onChange,
  labelFor,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  labelFor: (value: T) => string;
}) {
  return (
    <div className="cap-designer-seg" role="group" aria-label={labelFor(value)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={value === option.value ? "is-active" : undefined}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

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

export function CapDesignerLogoImageField({
  locale,
  hasImage,
  onApply,
  onClear,
  onError,
}: {
  locale: Locale;
  hasImage: boolean;
  onApply: (dataUrl: string) => void;
  onClear: () => void;
  onError: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function ingest(file: File) {
    setBusy(true);
    try {
      onApply(await readLogoImageFile(file));
    } catch {
      onError();
    } finally {
      setBusy(false);
    }
  }

  return (
    <CapDesignerField label={t(locale, "designer.logoImageTitle")}>
      <p className="cap-designer-inspector-hint">{t(locale, "designer.logoImageHint")}</p>
      <div className="cap-designer-logo-image-actions">
        <Button
          variant="secondary"
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {t(locale, "designer.logoImageUpload")}
        </Button>
        {hasImage ? (
          <Button variant="ghost" type="button" disabled={busy} onClick={onClear}>
            {t(locale, "designer.logoImageClear")}
          </Button>
        ) : null}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void ingest(file);
        }}
      />
    </CapDesignerField>
  );
}

export async function applyLogoPasteFromClipboard(
  data: DataTransfer,
  onApply: (dataUrl: string) => void,
  onError: () => void,
) {
  try {
    const url = await readLogoImageFromClipboard(data);
    if (url) onApply(url);
  } catch {
    onError();
  }
}

export function CapDesignerNavPanel({
  locale,
  design,
  selectedLayer,
  onSelect,
  onToggleVisibility,
  onFormatChange,
}: {
  locale: Locale;
  design: CapDesignState;
  selectedLayer: CapDesignerLayerId;
  onSelect: (id: CapDesignerLayerId) => void;
  onToggleVisibility: (key: keyof CapDesignState, value: boolean) => void;
  onFormatChange: (format: ArtworkFormat) => void;
}) {
  const isCap = design.format === "cap";

  return (
    <aside className="cap-designer-panel cap-designer-panel-nav" aria-label={t(locale, "designer.panelLayers")}>
      <div className="cap-designer-format-tabs" role="tablist" aria-label={t(locale, "designer.format.cap")}>
        <button
          type="button"
          role="tab"
          aria-selected={isCap}
          className={isCap ? "is-active" : undefined}
          onClick={() => onFormatChange("cap")}
        >
          {t(locale, "designer.format.cap")}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={!isCap}
          className={!isCap ? "is-active" : undefined}
          onClick={() => onFormatChange("sticker")}
        >
          {t(locale, "designer.format.sticker")}
        </button>
      </div>
      <header className="cap-designer-panel-head">
        <h2>{t(locale, "designer.panelLayers")}</h2>
      </header>
      <ul className="cap-designer-layer-list">
        {CAP_DESIGNER_LAYERS.map((layer) => {
          const selected = selectedLayer === layer.id;
          const visibilityKey = layer.visibilityKey;
          const hidden = visibilityKey ? !design[visibilityKey] : false;
          return (
            <li key={layer.id}>
              <div
                className={`cap-designer-layer-item ${selected ? "is-selected" : ""}`.trim()}
                aria-current={selected ? "true" : undefined}
              >
                <button
                  type="button"
                  className="cap-designer-layer-select"
                  onClick={() => onSelect(layer.id)}
                >
                  <span className="cap-designer-layer-name">{t(locale, layer.labelKey)}</span>
                </button>
                {visibilityKey ? (
                  <button
                    type="button"
                    className={`cap-designer-layer-eye ${hidden ? "is-off" : ""}`.trim()}
                    aria-label={t(locale, hidden ? "designer.layerShow" : "designer.layerHide")}
                    onClick={() => onToggleVisibility(visibilityKey, hidden)}
                  >
                    {hidden ? "◌" : "◉"}
                  </button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
      <footer className="cap-designer-nav-foot">
        <span>{t(locale, "designer.isoNote")}</span>
      </footer>
    </aside>
  );
}
