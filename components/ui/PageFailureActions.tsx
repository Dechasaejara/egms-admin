"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { t, type Locale } from "@/lib/i18n";
import { clearGatewayNetworkFailure } from "@/lib/ui/gateway-backoff";

export function PageFailureActions({ locale }: { locale: Locale }) {
  const router = useRouter();
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      <Button
        type="button"
        variant="primary"
        onClick={() => {
          clearGatewayNetworkFailure();
          router.refresh();
        }}
      >
        {t(locale, "error.retry")}
      </Button>
    </div>
  );
}
