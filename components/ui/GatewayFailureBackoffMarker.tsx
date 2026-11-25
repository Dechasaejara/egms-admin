"use client";

import { useEffect } from "react";
import type { QueryFailure } from "@/lib/query";
import {
  isGatewayNetworkFailureCode,
  isGatewayRateLimitFailure,
  markGatewayNetworkFailure,
  markGatewayRateLimitFailure,
} from "@/lib/ui/gateway-backoff";

/** Records gateway transport failures so live pollers back off. */
export function GatewayFailureBackoffMarker({ error }: { error?: QueryFailure }) {
  useEffect(() => {
    if (!error) return;
    if (isGatewayRateLimitFailure(error.status, error.code)) {
      markGatewayRateLimitFailure();
      return;
    }
    if (isGatewayNetworkFailureCode(error.code, error.status)) {
      markGatewayNetworkFailure();
    }
  }, [error]);

  return null;
}