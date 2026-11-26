import type { ReactNode } from "react";
import { Dropdown, type DropdownOption } from "@/components/ui/Dropdown";
import { PageSection } from "@/components/ui/PageSection";
import { SwitchField } from "@/components/ui/SwitchField";
import type { Locale } from "@/lib/i18n";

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
