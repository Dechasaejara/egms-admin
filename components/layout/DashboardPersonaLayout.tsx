import type { ReactNode } from "react";
import { Inline, Stack } from "@dechasaejara/react";

/** Main + optional side rail using DS layout primitives. */
export function DashboardPersonaLayout({
  main,
  aside,
}: {
  main: ReactNode;
  aside?: ReactNode;
}) {
  if (!aside) {
    return <Stack gap="lg">{main}</Stack>;
  }

  return (
    <Inline gap="lg" align="start" wrap className="egms-dashboard-persona">
      <div className="mehbub-panel-grow">{main}</div>
      <aside className="mehbub-panel-side">{aside}</aside>
    </Inline>
  );
}
