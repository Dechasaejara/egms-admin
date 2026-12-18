"use client";

import { PageCanvas, Stack } from "@dechasaejara/react";
import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from "react";

/**
 * Authenticated main column — Mehbub page canvas (replaces `.app-workspace` + `.page-shell`).
 */
export function AppMainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="app-workspace">
      <PageCanvas className="egms-page-canvas" as="div">
        {children}
      </PageCanvas>
    </div>
  );
}

/** Standard vertical rhythm for route bodies, loading skeletons, and panels. */
export function PageContentStack({
  children,
  className = "",
  ...props
}: {
  children: ReactNode;
  className?: string;
} & Omit<ComponentPropsWithoutRef<typeof Stack>, "children">) {
  return (
    <Stack
      gap={6}
      className={["page-stack route-page-stack agency-stack", className]
        .filter(Boolean)
        .join(" ")}
      style={
        { "--agency-layout-gap": "var(--page-stack-gap)" } as CSSProperties
      }
      {...props}
    >
      {children}
    </Stack>
  );
}