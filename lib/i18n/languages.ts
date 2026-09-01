import type { ReferenceItem } from "@/lib/api/types";
import { isLocale, type Locale } from "@/lib/i18n/config";

export type LocaleOption = {
  value: string;
  label: string;
  searchText?: string;
};

function languageLabel(item: ReferenceItem, locale: Locale) {
  if (locale === "am" && item.nameAm) return item.nameAm;
  return item.nameEn || item.nameAm || item.code;
}

export function localeOptionsFromLanguages(
  languages: ReferenceItem[],
  locale: Locale,
  fallback: LocaleOption[],
): LocaleOption[] {
  const options = languages
    .filter((item) => item.status !== "INACTIVE")
    .flatMap((item) => {
      const code = item.code.toLowerCase();
      if (!isLocale(code)) return [];
      return [
        {
          value: code,
          label: languageLabel(item, locale),
          searchText: `${item.code} ${item.nameEn} ${item.nameAm ?? ""}`,
        },
      ];
    });

  return options.length ? options : fallback;
}
