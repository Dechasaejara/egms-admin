import { LoginPage, type LoginSearchParams } from "@/features/auth/LoginPage";
import { getLocale } from "@/lib/i18n/server";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function LoginRoutePage({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}) {
  const locale = await getLocale();
  const params = await searchParams;

  return <LoginPage locale={locale} searchParams={params} />;
}
