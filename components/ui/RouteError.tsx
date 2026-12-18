"use client";

import { Button } from "@/components/ui/Button";
import { Surface } from "@/components/ui/Card";
import { t, type Locale } from "@/lib/i18n";
import { isLocale, LOCALE_COOKIE } from "@/lib/i18n/config";

function cookieLocale(): Locale {
  if (typeof document === "undefined") return "en";
  const match = document.cookie.match(new RegExp(`${LOCALE_COOKIE}=([^;]+)`));
  return isLocale(match?.[1]) ? match[1] : "en";
}

export function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const locale = cookieLocale();
  return (
    <Surface role="alert" className="sm:p-8">
      <h1 className="text-lg font-semibold text-ink">{t(locale, "error.title")}</h1>
      <p className="mt-2 text-sm text-ink-soft">
        {error.message?.includes("Minified React error") &&
        error.message.includes("441")
          ? t(locale, "error.body")
          : error.message || t(locale, "error.body")}
      </p>
      {error.digest ? (
        <p className="mt-2 font-mono text-xs text-ink-soft">
          {t(locale, "error.reference", { digest: error.digest })}
        </p>
      ) : null}
      <Button type="button" className="mt-4" onClick={reset}>
        {t(locale, "error.retry")}
      </Button>
    </Surface>
  );
}
