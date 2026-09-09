"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { GridIcon } from "@/components/ui/data-grid/icons";
import { t, type Locale } from "@/lib/i18n";

function ServerGridSearchInner({
  locale,
  param = "q",
  defaultValue = "",
  placeholder,
}: {
  locale: Locale;
  param?: string;
  defaultValue?: string;
  placeholder?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(defaultValue);

  useEffect(() => {
    setValue(defaultValue);
  }, [defaultValue]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = value.trim();
      const current = searchParams.get(param)?.trim() ?? "";
      if (next === current) return;
      const params = new URLSearchParams(searchParams.toString());
      if (next) params.set(param, next);
      else params.delete(param);
      params.delete("page");
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [param, pathname, router, searchParams, value]);

  return (
    <label className="data-grid-search">
      <span className="sr-only">{placeholder ?? t(locale, "grid.search")}</span>
      <GridIcon name="search" className="data-grid-search-icon" />
      <input
        className="data-grid-search-input"
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder ?? t(locale, "grid.search")}
      />
      {value ? (
        <button
          type="button"
          className="data-grid-search-clear"
          onClick={() => setValue("")}
          aria-label={t(locale, "grid.clearSearch")}
        >
          <GridIcon name="close" />
        </button>
      ) : null}
    </label>
  );
}

export function ServerGridSearch(
  props: Parameters<typeof ServerGridSearchInner>[0],
) {
  return (
    <Suspense fallback={null}>
      <ServerGridSearchInner {...props} />
    </Suspense>
  );
}
