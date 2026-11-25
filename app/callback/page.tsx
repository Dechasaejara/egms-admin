import { LoginPanelFrame } from "@/components/auth/LoginPanelFrame";
import { OidcCallbackClient } from "@/components/auth/OidcCallbackClient";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export default async function OidcCallbackPage() {
  const locale = await getLocale();
  const name = t(locale, "app.name");

  return (
    <LoginPanelFrame locale={locale} name={name}>
      <OidcCallbackClient locale={locale} />
    </LoginPanelFrame>
  );
}
