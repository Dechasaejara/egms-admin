"use client";

import { setLocaleAction } from "@/lib/actions/locale";
import { t, type Locale } from "@/lib/i18n";

export function LocaleSwitcher({ locale }: { locale: Locale }) {
  return (
    <form action={setLocaleAction} className="header-switcher locale-switcher">
      <label className="header-switcher-label" htmlFor="locale">
        {t(locale, "common.language")}
      </label>
      <select
        id="locale"
        className="field h-11 w-full text-sm md:h-9"
        name="locale"
        defaultValue={locale}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
      >
        <option value="en">{t(locale, "common.english")}</option>
        <option value="am">{t(locale, "common.amharic")}</option>
      </select>
    </form>
  );
}
