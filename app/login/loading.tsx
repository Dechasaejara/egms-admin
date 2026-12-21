import { LoginLoading } from "@/features/auth/LoginLoading";
import { getLocale } from "@/lib/i18n/server";

export default async function LoginLoadingRoute() {
  const locale = await getLocale();
  return <LoginLoading locale={locale} />;
}
