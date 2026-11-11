import { CardSkeleton, MetricsSkeleton } from "@/components/ui/QueryState";

/** Home dashboard streaming fallback — metrics first, no full-page spinner. */
export function OverviewDashboardSkeleton() {
  return (
    <div className="dashboard-lome" aria-busy="true" aria-live="polite">
      <div className="dashboard-lome-center">
        <MetricsSkeleton />
        <div className="dashboard-lome-charts-row">
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <div className="dashboard-lome-split">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </div>
      <aside className="dashboard-lome-rail">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </aside>
    </div>
  );
}
