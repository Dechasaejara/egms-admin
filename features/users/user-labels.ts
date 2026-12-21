import { t, type Locale } from "@/lib/i18n";

export function accountProviderLabel(locale: Locale, provider: string) {
  if (provider === "OIDC") return t(locale, "users.accountProviderOidc");
  return t(locale, "users.accountProviderLocal");
}
