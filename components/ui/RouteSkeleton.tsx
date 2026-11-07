import { headers } from "next/headers";
import {
  DashboardSkeleton,
  DetailSkeleton,
  ListPageSkeleton,
} from "@/components/ui/QueryState";
import { getLocale } from "@/lib/i18n/server";
import { isDetailRoute, normalizeRoutePath } from "@/lib/route-skeleton";

export async function RouteSkeleton() {
  const locale = await getLocale();
  const pathname = normalizeRoutePath(
    (await headers()).get("x-pathname") ?? "/",
  );

  if (pathname === "/") {
    return <DashboardSkeleton locale={locale} />;
  }

  if (isDetailRoute(pathname)) {
    return <DetailSkeleton locale={locale} />;
  }

  return <ListPageSkeleton locale={locale} />;
}
