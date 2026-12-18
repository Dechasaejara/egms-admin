"use client";

import React from "react";
import { AgencyProvider } from "@dechasaejara/react";
import { EgmsTheme } from "@dechasaejara/brand-egms";

/** Mehbub DS root providers (see also `@/components/ui/AppProviders`). */
export function AppProviders({ children }: { children: React.ReactNode }) {
  return <AgencyProvider theme={EgmsTheme}>{children}</AgencyProvider>;
}
