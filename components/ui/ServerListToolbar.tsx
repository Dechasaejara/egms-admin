"use client";

import type { DropdownOption } from "@/components/ui/Dropdown";
import { ServerGridFacetSelect } from "@/components/ui/ServerGridFacetSelect";
import { ServerGridSearch } from "@/components/ui/ServerGridSearch";
import type { Locale } from "@/lib/i18n";

export type ServerListToolbarSearch = {
  param?: string;
  defaultValue?: string;
  placeholder?: string;
};

export type ServerListToolbarFacet = {
  param?: string;
  value?: string;
  options: DropdownOption[];
  /** Visible field label; falls back to `ariaLabel`. */
  label?: string;
  placeholder?: string;
  ariaLabel?: string;
  alsoClear?: string[];
};

export function ServerListToolbar({
  locale,
  search,
  facets = [],
}: {
  locale: Locale;
  search?: ServerListToolbarSearch;
  facets?: ServerListToolbarFacet[];
}) {
  return (
    <>
      {search ? (
        <ServerGridSearch
          locale={locale}
          param={search.param}
          defaultValue={search.defaultValue ?? ""}
          placeholder={search.placeholder}
        />
      ) : null}
      {facets.map((facet) => (
        <ServerGridFacetSelect
          key={facet.param ?? "status"}
          locale={locale}
          param={facet.param}
          value={facet.value ?? ""}
          options={facet.options}
          label={facet.label ?? facet.ariaLabel}
          placeholder={facet.label ?? facet.ariaLabel ?? facet.placeholder}
          ariaLabel={facet.ariaLabel}
          alsoClear={facet.alsoClear}
        />
      ))}
    </>
  );
}