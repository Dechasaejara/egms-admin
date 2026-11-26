"use client";

import { Suspense, useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Field } from "@/components/ui/Bilingual";
import { Dropdown, type DropdownOption } from "@/components/ui/Dropdown";
import { t, type Locale } from "@/lib/i18n";

function ServerGridFacetSelectInner({
  locale,
  param = "status",
  value = "",
  options,
  label,
  placeholder,
  ariaLabel,
  alsoClear = ["page"],
}: {
  locale: Locale;
  param?: string;
  value?: string;
  options: DropdownOption[];
  label?: string;
  placeholder?: string;
  ariaLabel?: string;
  alsoClear?: string[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const fieldLabel = label?.trim() || ariaLabel?.trim() || t(locale, "common.status");

  const onValueChange = useCallback(
    (next: string) => {
      const current = searchParams.get(param)?.trim() ?? "";
      if (next === current) return;
      const params = new URLSearchParams(searchParams.toString());
      if (next) params.set(param, next);
      else params.delete(param);
      for (const key of alsoClear) params.delete(key);
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname);
    },
    [alsoClear, param, pathname, router, searchParams],
  );

  return (
    <div className="data-grid-facet">
      <Field label={fieldLabel}>
        <Dropdown
          locale={locale}
          options={options}
          value={value}
          onValueChange={onValueChange}
          placeholder={placeholder ?? t(locale, "grid.allValues")}
          searchable
          clearable
          className="data-grid-facet-control"
          aria-label={ariaLabel ?? fieldLabel}
        />
      </Field>
    </div>
  );
}

export function ServerGridFacetSelect(
  props: Parameters<typeof ServerGridFacetSelectInner>[0],
) {
  return (
    <Suspense fallback={null}>
      <ServerGridFacetSelectInner {...props} />
    </Suspense>
  );
}