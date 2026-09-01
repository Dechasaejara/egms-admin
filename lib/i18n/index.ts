import { statusKey, titleCase, licenseTypeValue } from "@/lib/format";
import type { LicenseType } from "@/lib/api/types";
import { am } from "@/lib/i18n/am";
import { en, type Messages } from "@/lib/i18n/en";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";

const dictionaries: Record<Locale, Messages> = { en, am };

type NestedKey<T, Prefix extends string = ""> = T extends object
  ? {
      [K in keyof T & string]: T[K] extends string
        ? `${Prefix}${K}`
        : NestedKey<T[K], `${Prefix}${K}.`>;
    }[keyof T & string]
  : never;

export type MessageKey = NestedKey<Messages>;

function lookup(messages: Messages, key: string): string | undefined {
  let current: unknown = messages;
  for (const part of key.split(".")) {
    if (!current || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === "string" ? current : undefined;
}

export function t(
  locale: Locale,
  key: MessageKey | string,
  vars?: Record<string, string | number>,
) {
  const raw =
    lookup(dictionaries[locale], key) ??
    lookup(dictionaries[DEFAULT_LOCALE], key) ??
    key;
  if (!vars) return raw;
  return Object.entries(vars).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    raw,
  );
}

export function licenseTypeLabel(locale: Locale, type: LicenseType | string) {
  const code = licenseTypeValue(type);
  if (!code) return "—";
  const key = `licenses.types.${code}`;
  const translated =
    lookup(dictionaries[locale], key) ?? lookup(dictionaries[DEFAULT_LOCALE], key);
  if (translated) return translated;
  if (typeof type === "object") {
    const nameEn = type.nameEn ?? type.labelEn ?? type.name ?? "";
    const nameAm = type.nameAm ?? type.labelAm;
    const primary = locale === "am" ? nameAm || nameEn : nameEn || nameAm;
    if (primary) return primary;
  }
  return titleCase(code);
}

export function statusLabel(locale: Locale, status?: string | null) {
  if (!status) return "—";
  const key = `status.${statusKey(status)}`;
  const translated =
    lookup(dictionaries[locale], key) ?? lookup(dictionaries[DEFAULT_LOCALE], key);
  return translated ?? titleCase(status);
}

export function actionError(
  locale: Locale,
  state: { error?: string; errorKey?: string },
) {
  if (state.error) return state.error;
  if (state.errorKey) return t(locale, state.errorKey);
}

export function actionSuccess(
  locale: Locale,
  state: { ok?: boolean; okKey?: string },
  fallbackKey: MessageKey | string = "common.saved",
) {
  if (!state.ok) return undefined;
  if (state.okKey) return t(locale, state.okKey);
  return t(locale, fallbackKey);
}

export { type Locale } from "@/lib/i18n/config";
