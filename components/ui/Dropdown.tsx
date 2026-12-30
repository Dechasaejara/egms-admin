"use client";

import { useMemo } from "react";
import { Select } from "@dechasaejara/react";
import { Field } from "@/components/ui/Bilingual";
import {
  dropdownOptionsFrom,
  toSelectOptions,
  type DropdownOption,
} from "@/lib/dropdown-options";
import { t, type Locale } from "@/lib/i18n";

export type { DropdownOption };
export { dropdownOptionsFrom, toSelectOptions };

export function Dropdown({
  name,
  id,
  locale,
  options,
  placeholder,
  value,
  defaultValue = "",
  onValueChange,
  required = false,
  disabled = false,
  clearable,
  searchable = true,
  className,
  "aria-label": ariaLabel,
}: {
  name?: string;
  id?: string;
  locale: Locale;
  options: DropdownOption[];
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  searchable?: boolean;
  className?: string;
  "aria-label"?: string;
}) {
  const selectOptions = useMemo(() => toSelectOptions(options), [options]);
  const placeholderLabel = placeholder ?? ariaLabel ?? t(locale, "common.select");
  const searchPlaceholder =
    options.length > 0
      ? t(locale, "dropdown.searchCount", { count: options.length })
      : t(locale, "dropdown.search");
  const emptyText = options.length
    ? t(locale, "dropdown.noResults")
    : t(locale, "dropdown.noOptions");

  return (
    <Select
      id={id}
      name={name}
      options={selectOptions}
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange}
      required={required}
      disabled={disabled}
      searchable={searchable}
      clearable={clearable ?? !required}
      placeholder={placeholderLabel}
      searchPlaceholder={searchPlaceholder}
      emptyText={emptyText}
      className={["dropdown", className].filter(Boolean).join(" ")}
    />
  );
}

export function DropdownField({
  label,
  ...props
}: {
  label: string;
} & Parameters<typeof Dropdown>[0]) {
  return (
    <Field label={label} required={props.required} optional={!props.required}>
      <Dropdown {...props} />
    </Field>
  );
}
