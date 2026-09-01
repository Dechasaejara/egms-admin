"use client";

import { useMemo, useRef } from "react";
import { setLocaleAction } from "@/lib/actions/locale";
import { Dropdown } from "@/components/ui/Dropdown";
import { localeOptionsFromLanguages, type LocaleOption } from "@/lib/i18n/languages";
import { t, type Locale } from "@/lib/i18n";
import type { ReferenceItem } from "@/lib/api/types";

export function LocaleSwitcher({
  locale,
  languages,
}: {
  locale: Locale;
  languages: ReferenceItem[];
}) {
  const formRef = useRef<HTMLFormElement>(null);

  const options = useMemo(
    () =>
      localeOptionsFromLanguages(languages, locale, [
        { value: "en", label: t(locale, "common.english") },
        { value: "am", label: t(locale, "common.amharic") },
      ] satisfies LocaleOption[]),
    [languages, locale],
  );

  return (
    <form ref={formRef} action={setLocaleAction} className="header-switcher locale-switcher flex items-center gap-2">
     <div className="flex items-center gap-2">

      <label className="header-switcher-label" htmlFor="locale">
        {t(locale, "common.language")}
      </label>
      <Dropdown
        id="locale"
        locale={locale}
        name="locale"
        value={locale}
        searchable={options.length >= 7}
        clearable={false}
        onValueChange={() => formRef.current?.requestSubmit()}
        options={options}
      />
     </div>
    </form>
  );
}
