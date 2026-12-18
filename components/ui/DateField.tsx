"use client";

import { useMemo } from "react";
import {
  DateField as AgencyDateField,
  DatePicker,
} from "@dechasaejara/react";
import type { Locale } from "@/lib/i18n";

export type DateFieldMode = "date" | "datetime";

type DateFieldProps = {
  locale: Locale;
  name?: string;
  id?: string;
  mode?: DateFieldMode;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  min?: string;
  max?: string;
  placeholder?: string;
  clearable?: boolean;
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

/** Parse EGMS form strings: `YYYY-MM-DD` or `YYYY-MM-DDTHH:mm`. */
function parseFormValue(value: string | undefined): Date | null {
  if (!value?.trim()) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4] ?? 0);
  const minute = Number(match[5] ?? 0);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  if (hour > 23 || minute > 59) return null;
  const date = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

function formatFormValue(date: Date | null): string {
  if (!date || Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function localeTag(locale: Locale) {
  return locale === "am" ? "am-ET" : "en-GB";
}

function DateTimePickerField({
  locale,
  name,
  id,
  value,
  defaultValue = "",
  onValueChange,
  required = false,
  disabled = false,
  min,
  max,
  placeholder,
  clearable,
}: Omit<DateFieldProps, "mode">) {
  const isControlled = value !== undefined;
  const selected = useMemo(
    () => parseFormValue(isControlled ? value : defaultValue),
    [isControlled, value, defaultValue],
  );
  const minDate = useMemo(() => parseFormValue(min), [min]);
  const maxDate = useMemo(() => parseFormValue(max), [max]);

  return (
    <DatePicker
      id={id}
      name={name}
      locale={localeTag(locale)}
      value={isControlled ? selected : undefined}
      defaultValue={isControlled ? undefined : selected}
      onValueChange={
        onValueChange || isControlled
          ? (next) => onValueChange?.(formatFormValue(next))
          : undefined
      }
      showTimeSelect
      timeStep={1}
      minDate={minDate ?? undefined}
      maxDate={maxDate ?? undefined}
      required={required}
      disabled={disabled}
      placeholder={placeholder}
      clearable={clearable ?? !required}
      weekStartsOn={0}
    />
  );
}

export function DateField({
  locale,
  mode = "date",
  ...props
}: DateFieldProps) {
  if (mode === "datetime") {
    return <DateTimePickerField locale={locale} {...props} />;
  }

  return (
    <AgencyDateField
      name={props.name}
      id={props.id}
      value={props.value}
      defaultValue={props.defaultValue}
      onValueChange={props.onValueChange}
      required={props.required}
      disabled={props.disabled}
      min={props.min}
      max={props.max}
      placeholder={props.placeholder}
      clearable={props.clearable}
    />
  );
}
