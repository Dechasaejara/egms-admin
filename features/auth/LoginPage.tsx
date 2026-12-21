import { AuthLoginPanel } from "@/features/auth/components/AuthLoginPanel";
import { LoginPanelFrame } from "@/features/auth/components/LoginPanelFrame";
import { LoginStatusAlerts } from "@/features/auth/components/LoginStatusAlerts";
import {
  resolveLoginPageModel,
  type LoginSearchParams,
} from "@/features/auth/login-page-model";
import type { Locale } from "@/lib/i18n";

export type { LoginSearchParams };

export function LoginPage({
  locale,
  searchParams,
}: {
  locale: Locale;
  searchParams: LoginSearchParams;
}) {
  const { nextPath, skipOidcResume, oidcPrimary, localLoginEnabled, alerts } =
    resolveLoginPageModel(searchParams);

  return (
    <LoginPanelFrame locale={locale}>
      <LoginStatusAlerts locale={locale} {...alerts} />
      <AuthLoginPanel
        locale={locale}
        nextPath={nextPath}
        oidcPrimary={oidcPrimary}
        localLoginEnabled={localLoginEnabled}
        skipOidcResume={skipOidcResume}
      />
    </LoginPanelFrame>
  );
}
