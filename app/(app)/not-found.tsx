import { NotFoundState } from "@/components/ui/QueryState";
import { getLocale } from "@/lib/i18n/server";

export default async function AppNotFound() {
  const locale = await getLocale();
  return <NotFoundState locale={locale} />;
}
