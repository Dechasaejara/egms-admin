import type { ReactNode } from "react";
import {
  GridCol as AgencyGridCol,
  LayoutGrid as AgencyLayoutGrid,
  type ColSpan,
  type ColStart,
  type GridColProps,
  type LayoutGridGap,
  type LayoutGridProps,
} from "@dechasaejara/react";

export type { ColSpan, ColStart, GridColProps, LayoutGridGap, LayoutGridProps };

/** Mehbub 12-column design grid — mobile stacks to one column until `sm`. */
export function LayoutGrid({
  children,
  className,
  gap = "md",
  columns = 12,
  as,
}: LayoutGridProps) {
  return (
    <AgencyLayoutGrid
      as={as}
      columns={columns}
      gap={gap}
      className={["egms-layout-grid", className].filter(Boolean).join(" ")}
    >
      {children}
    </AgencyLayoutGrid>
  );
}

export function GridCol({
  children,
  className,
  span = "full",
  sm,
  md,
  lg,
  xl,
  start,
  smStart,
  mdStart,
  lgStart,
  xlStart,
  as,
}: GridColProps) {
  return (
    <AgencyGridCol
      as={as}
      span={span}
      sm={sm}
      md={md}
      lg={lg}
      xl={xl}
      start={start}
      smStart={smStart}
      mdStart={mdStart}
      lgStart={lgStart}
      xlStart={xlStart}
      className={["egms-grid-col", className].filter(Boolean).join(" ")}
    >
      {children}
    </AgencyGridCol>
  );
}

/** Page-level 12-col grid. Direct children default to full width via CSS. */
export function PageGrid({
  children,
  className = "",
  gap = "md",
  as,
}: {
  children: ReactNode;
  className?: string;
  gap?: LayoutGridGap;
  as?: LayoutGridProps["as"];
}) {
  return (
    <LayoutGrid
      as={as}
      gap={gap}
      className={["egms-page-grid", className].filter(Boolean).join(" ")}
    >
      {children}
    </LayoutGrid>
  );
}

/** Full-width page band (header, list shell, alerts). */
export function PageColFull({
  children,
  className,
  as,
}: {
  children: ReactNode;
  className?: string;
  as?: GridColProps["as"];
}) {
  return (
    <GridCol span="full" as={as} className={className}>
      {children}
    </GridCol>
  );
}

/** Half width from `md` up; stacks full on mobile. */
export function PageColHalf({
  children,
  className,
  as,
}: {
  children: ReactNode;
  className?: string;
  as?: GridColProps["as"];
}) {
  return (
    <GridCol span="full" md={6} as={as} className={className}>
      {children}
    </GridCol>
  );
}

/** Main column for detail / dashboard (8/12 from `lg`). */
export function PageColMain({
  children,
  className,
  as,
}: {
  children: ReactNode;
  className?: string;
  as?: GridColProps["as"];
}) {
  return (
    <GridCol span="full" lg={8} as={as} className={className}>
      {children}
    </GridCol>
  );
}

/** Side rail (4/12 from `lg`); stacks below main on mobile. */
export function PageColAside({
  children,
  className,
  as,
}: {
  children: ReactNode;
  className?: string;
  as?: GridColProps["as"];
}) {
  return (
    <GridCol span="full" lg={4} as={as} className={className}>
      {children}
    </GridCol>
  );
}

/** Third width from `md` (KPI / queue cards). */
export function PageColThird({
  children,
  className,
  as,
}: {
  children: ReactNode;
  className?: string;
  as?: GridColProps["as"];
}) {
  return (
    <GridCol span="full" sm={6} md={4} as={as} className={className}>
      {children}
    </GridCol>
  );
}

/** Quarter width from `lg` (metric strips). */
export function PageColQuarter({
  children,
  className,
  as,
}: {
  children: ReactNode;
  className?: string;
  as?: GridColProps["as"];
}) {
  return (
    <GridCol span="full" sm={6} lg={3} as={as} className={className}>
      {children}
    </GridCol>
  );
}
