import { AccountPage } from "@/features/account/AccountPage";
import { getShellLanguages } from "@/lib/app-shell-data";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function AccountRoutePage() {
  const [{ locale, session }, languages] = await Promise.all([
    loadPageBootstrap(),
    getShellLanguages(),
  ]);
  return (
    <AccountPage locale={locale} user={session.user} languages={languages} />
  );
}
