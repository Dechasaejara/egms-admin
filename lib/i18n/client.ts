"use client";

import { LOCALE_COOKIE, type Locale } from "@/lib/i18n/config";

const MAX_AGE = 60 * 60 * 24 * 365;

export function writeLocaleCookie(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${MAX_AGE}; SameSite=Lax`;
}
