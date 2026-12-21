import { redirect } from "next/navigation";
import { ChangePasswordForm } from "@/components/forms/ChangePasswordForm";
import { AppLogo } from "@/components/ui/AppLogo";
import { getSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ChangePasswordPage() {
  const locale = await getLocale();
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.user.mustChangePassword || session.user.accountProvider === "OIDC") {
    redirect("/");
  }

  const name = t(locale, "app.name");

  return (
    <div className="login-shell login-shell-minimal">
      <div className="login-panel">
        <div className="login-panel-inner">
          <div className="login-form-card">
            <div className="login-form-card-body">
              <div className="login-panel-brand mb-4">
                <AppLogo alt={name} size="md" />
              </div>
              <header className="login-form-head">
                <h1 className="login-form-title">{t(locale, "login.changePasswordTitle")}</h1>
              </header>
              <ChangePasswordForm locale={locale} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
