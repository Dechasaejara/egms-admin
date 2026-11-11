import { RouteSkeleton } from "@/components/ui/RouteSkeleton";

/** Path-aware fallback (list / detail / home) while layout session + page RSC stream. */
export default async function AppLoading() {
  return <RouteSkeleton />;
}
