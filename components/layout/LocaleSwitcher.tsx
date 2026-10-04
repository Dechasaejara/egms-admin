"use client";

import { useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  HeaderChromeButton,
  HeaderChromeMenu,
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
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [open, setOpen] = useState(false);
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

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  function onLocaleChange(next: string) {
    if (!isLocale(next) || next === locale || pending) return;
    writeLocaleCookie(next);
    setOpen(false);
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <HeaderChromeMenu>
      <div ref={rootRef}>
        <HeaderChromeButton
          label={t(locale, "common.language")}
          expanded={open}
          aria-controls={panelId}
          disabled={pending}
          onClick={() => setOpen((current) => !current)}
        >
          <NavIcon name="globe" className="header-chrome-icon" />
          <span className="sr-only">{activeLabel}</span>
        </HeaderChromeButton>

        {open ? (
          <HeaderChromePanel id={panelId} title={t(locale, "common.language")}>
            <ul className="header-chrome-menu-list">
              {options.map((option) => (
                <li key={option.value}>
                  <button
                    type="button"
                    className={`header-chrome-menu-item ${
                      option.value === locale ? "is-active" : ""
                    }`.trim()}
                    disabled={pending}
                    onClick={() => onLocaleChange(option.value)}
                  >
                    <span className="header-chrome-locale-code" aria-hidden>
                      {option.value.toUpperCase()}
                    </span>
                    {option.label}
                  </button>
                </li>
              ))}
            </ul>
          </HeaderChromePanel>
        ) : null}
      </div>
    </HeaderChromeMenu>
  );
}
