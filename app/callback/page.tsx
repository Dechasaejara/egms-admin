import { LoginPanelFrame } from "@/features/auth/components/LoginPanelFrame";
import { OidcCallbackClient } from "@/components/auth/OidcCallbackClient";
import { getLocale } from "@/lib/i18n/server";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function OidcCallbackPage() {
  const locale = await getLocale();

  return (
    <LoginPanelFrame locale={locale}>
      <OidcCallbackClient locale={locale} />
    </LoginPanelFrame>
  );
}
