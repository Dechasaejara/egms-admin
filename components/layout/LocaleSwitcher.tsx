"use client";

import { cx } from "@dechasaejara/utils";
import { useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  HeaderChromeButton,
  HeaderChromeMenu,
  HeaderChromeMenuItem,
  HeaderChromePanel,
} from "@/components/layout/HeaderChrome";
import { NavIcon } from "@/components/layout/NavIcon";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { writeLocaleCookie } from "@/lib/i18n/client";
import { localeOptionsFromLanguages, type LocaleOption } from "@/lib/i18n/languages";
import { t } from "@/lib/i18n";
import type { ReferenceItem } from "@/lib/api/types";

export function LocaleSwitcher({
  locale,
  languages,
}: {
  locale: Locale;
  languages: ReferenceItem[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const options = useMemo(
    () =>
      localeOptionsFromLanguages(languages, locale, [
        { value: "en", label: t(locale, "common.english") },
        { value: "am", label: t(locale, "common.amharic") },
      ] satisfies LocaleOption[]),
    [languages, locale],
  );

  const activeLabel =
    options.find((option) => option.value === locale)?.label ??
    t(locale, "common.language");

  function onLocaleChange(next: string) {
    if (!isLocale(next) || next === locale || pending) return;
    writeLocaleCookie(next);
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <HeaderChromeMenu className="locale-switcher">
      <HeaderChromeButton
        label={t(locale, "common.language")}
        disabled={pending}
      >
        <NavIcon name="globe" className="header-chrome-icon" />
        <span className="sr-only">{activeLabel}</span>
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