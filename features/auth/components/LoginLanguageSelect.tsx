"use client";

import { useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FitSelect } from "@/components/ui/FitSelect";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { writeLocaleCookie } from "@/lib/i18n/client";
import { t } from "@/lib/i18n";

const LOCALE_OPTIONS = (locale: Locale) => [
  { value: "en", label: t(locale, "common.english") },
  { value: "am", label: t(locale, "common.amharic") },
];

export function LoginLanguageSelect({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const options = useMemo(() => LOCALE_OPTIONS(locale), [locale]);

  return (
    <FitSelect
      value={locale}
      options={options}
      disabled={pending}
      searchable={false}
      clearable={false}
      size="sm"
      label={t(locale, "common.language")}
      className="login-language-select"
      classNames={{ label: "sr-only", root: "login-language-select-root" }}
      placeholder={t(locale, "common.language")}
      onValueChange={(next) => {
        if (!isLocale(next) || next === locale || pending) return;
        writeLocaleCookie(next);
        startTransition(() => {
          router.refresh();
        });
      }}
    />
  );
}
