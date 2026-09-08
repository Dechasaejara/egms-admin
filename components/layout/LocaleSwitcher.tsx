"use client";

import { useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Dropdown } from "@/components/ui/Dropdown";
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

  function onLocaleChange(next: string) {
    if (!isLocale(next) || next === locale || pending) return;

    writeLocaleCookie(next);
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <div className="header-switcher locale-switcher flex items-center gap-2">
      <label className="header-switcher-label" htmlFor="locale">
        {t(locale, "common.language")}
      </label>
      <Dropdown
        id="locale"
        locale={locale}
        value={locale}
        disabled={pending}
        searchable={options.length >= 7}
        clearable={false}
        onValueChange={onLocaleChange}
        options={options}
        aria-label={t(locale, "common.language")}
      />
    </div>
  );
}
