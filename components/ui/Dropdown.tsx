"use client";

import { useMemo } from "react";
import { Select, type SelectOption } from "@dechasaejara/react";
import { Field } from "@/components/ui/Bilingual";
import { t, type Locale } from "@/lib/i18n";

export type DropdownOption = {
  value: string;
  label: string;
  disabled?: boolean;
  searchText?: string;
};

function toSelectOptions(options: DropdownOption[]): SelectOption[] {
  return options.map((option) => ({
    value: option.value,
    label: option.label,
    disabled: option.disabled,
    description: option.searchText,
  }));
}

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
    <Field label={label}>
      <Dropdown {...props} />
    </Field>
  );
}

export function dropdownOptionsFrom<T>(
  items: T[],
  map: (item: T) => DropdownOption | null | undefined,
) {
  return items
    .map(map)
    .filter((option): option is DropdownOption => Boolean(option?.value !== undefined));
}