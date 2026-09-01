"use client";

import type { ReactNode } from "react";
import { ConnectionMonitor } from "@/components/layout/ConnectionMonitor";
import { ToastProvider } from "@/components/ui/Toast";
import type { Locale } from "@/lib/i18n";

export function AppProviders({
  children,
  locale,
}: {
  children: ReactNode;
  locale: Locale;
}) {
  return (
    <ToastProvider>
      <ConnectionMonitor locale={locale} />
      {children}
    </ToastProvider>
  );
}
