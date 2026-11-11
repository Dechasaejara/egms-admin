import { ListPageSkeleton } from "@/components/ui/QueryState";
import { getLocale } from "@/lib/i18n/server";

/** Per-route `loading.tsx` for heavy list pages (strategy A). */
export async function ListRouteLoading() {
  const locale = await getLocale();
  return <ListPageSkeleton locale={locale} />;
}
