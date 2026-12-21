"use client";

import { useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cx } from "@dechasaejara/utils";
import { FitSelect } from "@/components/ui/FitSelect";
import {
  HeaderChromeButton,
  HeaderChromeMenu,
  HeaderChromeMenuItem,
  HeaderChromePanel,
} from "@/components/layout/HeaderChrome";
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { writeLocaleCookie } from "@/lib/i18n/client";
import { localeOptionsFromLanguages, type LocaleOption } from "@/lib/i18n/languages";
import { t } from "@/lib/i18n";
import type { ReferenceItem } from "@/lib/api/types";

function withReadableLabels(
  options: LocaleOption[],
  fallback: LocaleOption[],
): LocaleOption[] {
  if (!options.length) return fallback;
  return options.map((option) => {
    const known = fallback.find((item) => item.value === option.value);
    const looksLikeCode =
      option.label.trim().toLowerCase() === option.value.toLowerCase() ||
      option.label.trim().length <= 3;
    if (known && looksLikeCode) {
      return { ...option, label: known.label };
    }
    return option;
  });
}

export function LocaleSwitcher({
  locale,
  languages,
}: {
  locale: Locale;
  languages: ReferenceItem[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const compact = useMediaQuery("(max-width: 56rem)");

  const fallback = useMemo(
    () =>
      [
        { value: "en", label: t(locale, "common.english") },
        { value: "am", label: t(locale, "common.amharic") },
      ] satisfies LocaleOption[],
    [locale],
  );

  const options = useMemo(
    () =>
      withReadableLabels(
        localeOptionsFromLanguages(languages, locale, fallback),
        fallback,
      ),
    [languages, locale, fallback],
  );

  function onLocaleChange(next: string) {
    if (!isLocale(next) || next === locale || pending) return;
    writeLocaleCookie(next);
    startTransition(() => {
      router.refresh();
    });
  }

  if (compact) {
    return (
      <HeaderChromeMenu className="egms-admin-header-locale-menu">
        <HeaderChromeButton
          label={`${t(locale, "common.language")}: ${
            options.find((option) => option.value === locale)?.label ??
            t(locale, "common.language")
          }`}
          disabled={pending}
        >
          <span className="egms-admin-header-locale-code" aria-hidden>
            {locale.toUpperCase()}
          </span>
        </HeaderChromeButton>
        <HeaderChromePanel title={t(locale, "common.language")}>
          <ul className="header-chrome-menu-list">
            {options.map((option) => (
              <li key={option.value}>
                <HeaderChromeMenuItem
                  type="button"
                  className={cx(option.value === locale && "is-active")}
                  disabled={pending}
                  onClick={() => onLocaleChange(option.value)}
                >
                  <span className="header-chrome-locale-code" aria-hidden>
                    {option.value.toUpperCase()}
                  </span>
                  {option.label}
                </HeaderChromeMenuItem>
              </li>
            ))}
          </ul>
        </HeaderChromePanel>
      </HeaderChromeMenu>
    );
  }

  return (
    <FitSelect
      value={locale}
      options={options}
      disabled={pending}
      searchable={false}
      clearable={false}
      size="sm"
      label={t(locale, "common.language")}
      className="egms-admin-header-select"
      classNames={{
        label: "sr-only",
        root: "egms-admin-header-select-root",
      }}
      placeholder={t(locale, "common.language")}
      onValueChange={onLocaleChange}
    />
  );
}
