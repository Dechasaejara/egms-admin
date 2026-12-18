import { Stack } from "@dechasaejara/react";
import { CardSkeleton, MetricsSkeleton } from "@/components/ui/QueryState";

/** Home dashboard streaming fallback — metrics first, no full-page spinner. */
export function OverviewDashboardSkeleton() {
  return (
    <Stack gap="lg" aria-busy="true" aria-live="polite">
      <CardSkeleton />
      <MetricsSkeleton />
      <div className="mehbub-dashboard-charts">
        <div className="mehbub-panel-grow">
          <CardSkeleton />
        </div>
        <div className="mehbub-panel-side">
          <CardSkeleton />
        </div>
      </div>
      <CardSkeleton />
    </Stack>
  );
}
