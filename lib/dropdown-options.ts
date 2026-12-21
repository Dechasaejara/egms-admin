export type DropdownOption = {
  value: string;
  label: string;
  disabled?: boolean;
  /** Visible secondary line under the label. Do not put search-only haystacks here. */
  description?: string;
  /** Extra search terms — never shown as a second line under the label. */
  searchText?: string;
};

export type DropdownSelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
  description?: string;
  searchText?: string;
};

export function toSelectOptions(options: DropdownOption[]): DropdownSelectOption[] {
  return options.map((option) => {
    const description = option.description?.trim() || undefined;
    const searchText = option.searchText?.trim() || undefined;
    return {
      value: option.value,
      label: option.label,
      disabled: option.disabled,
      ...(description ? { description } : {}),
      ...(searchText ? { searchText } : {}),
    };
  });
}

export function dropdownOptionsFrom<T>(
  items: T[],
  map: (item: T) => DropdownOption | null | undefined,
) {
  return items
    .map(map)
    .filter((option): option is DropdownOption => Boolean(option?.value !== undefined));
}
