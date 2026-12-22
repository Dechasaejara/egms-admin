import { redirect } from "next/navigation";
import { ChangePasswordForm } from "@/components/forms/ChangePasswordForm";
import { LoginPanelFrame } from "@/features/auth/components/LoginPanelFrame";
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

  return (
    <LoginPanelFrame
      locale={locale}
      showTagline={false}
      pageHeading={
        <h1 className="login-change-password-title">
          {t(locale, "login.changePasswordTitle")}
        </h1>
      }
    >
      <ChangePasswordForm locale={locale} />
    </LoginPanelFrame>
  );
}
