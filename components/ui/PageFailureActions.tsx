"use client";

import { useRouter } from "next/navigation";
import { t, type Locale } from "@/lib/i18n";
import { clearGatewayNetworkFailure } from "@/lib/ui/gateway-backoff";

export function PageFailureActions({ locale }: { locale: Locale }) {
  const router = useRouter();
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      <button
        type="button"
        className="btn btn-primary"
        onClick={() => {
          clearGatewayNetworkFailure();
          router.refresh();
        }}
      >
        {t(locale, "error.retry")}
      </button>
    </div>
  );
}
