import { headers } from "next/headers";
import {
  DashboardSkeleton,
  DetailSkeleton,
  ListPageSkeleton,
} from "@/components/ui/QueryState";
import { isDetailRoute, normalizeRoutePath } from "@/lib/route-skeleton";

export async function RouteSkeleton() {
  const pathname = normalizeRoutePath(
    (await headers()).get("x-pathname") ?? "/",
  );

  if (pathname === "/") {
    return <DashboardSkeleton />;
  }

  if (isDetailRoute(pathname)) {
    return <DetailSkeleton />;
  }

  return <ListPageSkeleton />;
}
