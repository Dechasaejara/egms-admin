import { CardSkeleton, MetricsSkeleton } from "@/components/ui/QueryState";

/** Home dashboard streaming fallback — metrics first, no full-page spinner. */
export function OverviewDashboardSkeleton() {
  return (
    <div className="dashboard-lome" aria-busy="true" aria-live="polite">
      <div className="dashboard-lome-center">
        <CardSkeleton />
        <MetricsSkeleton />
        <div className="dashboard-lome-charts-row">
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <CardSkeleton />
      </div>
    </div>
  );
}
