import type { ReactNode } from "react";

/** Main + right rail — same grid as Lome overview for tax/org dashboards. */
export function DashboardPersonaLayout({
  main,
  aside,
}: {
  main: ReactNode;
  aside?: ReactNode;
}) {
  if (!aside) {
    return <div className="dashboard-lome-center">{main}</div>;
  }

  return (
    <div className="dashboard-lome">
      <div className="dashboard-lome-center">{main}</div>
      <aside className="dashboard-lome-rail">{aside}</aside>
    </div>
  );
}
