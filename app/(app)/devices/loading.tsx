import { ListPageSkeleton } from "@/components/ui/QueryState";
import { getLocale } from "@/lib/i18n/server";

export default async function DevicesLoading() {
  const locale = await getLocale();
  return <ListPageSkeleton locale={locale} />;
}
