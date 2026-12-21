"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { NavIcon } from "@/components/layout/NavIcon";
import { Button } from "@/components/ui/Button";
import { t, type Locale } from "@/lib/i18n";
import { clearGatewayNetworkFailure } from "@/lib/ui/gateway-backoff";

/** Manual refresh for the Overview stamp live panel (no auto-poll). */
export function OverviewStampRefreshButton({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      className="overview-stamp-refresh"
      disabled={pending}
      aria-busy={pending}
      icon={<NavIcon name="refresh" />}
      onClick={() => {
        clearGatewayNetworkFailure();
        startTransition(() => {
          router.refresh();
        });
      }}
    >
      {t(locale, "grid.refresh")}
    </Button>
  );
}
