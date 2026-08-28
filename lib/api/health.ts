import "server-only";
import { apiRequest } from "@/lib/api/client";

export type HealthStatus = {
  status?: string;
  info?: unknown;
  error?: unknown;
  details?: unknown;
};

export function getHealth() {
  return apiRequest<HealthStatus>("/health");
}
