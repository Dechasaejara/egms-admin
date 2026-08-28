import "server-only";
import { apiRequest } from "@/lib/api/client";
import type { AdminDashboard } from "@/lib/api/types";

export function getAdminDashboard(token: string) {
  return apiRequest<AdminDashboard>("/dashboard/admin", { token });
}
