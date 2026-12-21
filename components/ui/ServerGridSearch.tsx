"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Input } from "@dechasaejara/react";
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
  const label = placeholder ?? t(locale, "grid.search");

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
    <div className="agency-data-grid-search">
      <Input
        type="search"
        size="sm"
        aria-label={label}
        className="agency-data-grid-search-input"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={label}
      />
      {value ? (
        <button
          type="button"
          className="agency-data-grid-search-clear"
          onClick={() => setValue("")}
          aria-label={t(locale, "grid.clearSearch")}
        >
          <GridIcon name="close" />
        </button>
      ) : null}
    </div>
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