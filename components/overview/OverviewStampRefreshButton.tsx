"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { NavIcon } from "@/components/layout/NavIcon";
import { t, type Locale } from "@/lib/i18n";
import { clearGatewayNetworkFailure } from "@/lib/ui/gateway-backoff";

/** Manual refresh for the Overview stamp live panel (no auto-poll). */
export function OverviewStampRefreshButton({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      className="btn btn-secondary btn-sm overview-stamp-refresh"
      disabled={pending}
      aria-busy={pending}
      onClick={() => {
        clearGatewayNetworkFailure();
        startTransition(() => {
          router.refresh();
        });
      }}
    >
      <NavIcon name="refresh" />
      <span>{t(locale, "grid.refresh")}</span>
    </button>
  );
}
