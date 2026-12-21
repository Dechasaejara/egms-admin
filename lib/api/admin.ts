import "server-only";
import { cache } from "react";
import { apiListAll, apiPage, apiRequest } from "@/lib/api/client";
import type {
  AdminPermission,
  AdminReferenceResource,
  AdminReferenceRow,
  AdminRole,
  ConfigRevision,
  ExternalSystem,
  FeatureFlag,
  JobSchedule,
  NotificationTemplate,
  ReportJob,
  SystemConfig,
  WorkflowDefinition,
  WorkflowInstance,
} from "@/lib/api/types";

/**
 * OpenAPI (`GET /admin/roles`, `GET /admin/permissions`): no query params —
 * gateway returns the full collection (array or `{ data }`).
 */
async function adminCollection<T>(token: string, path: string) {
  const result = await apiPage<T>(path, { token });
  return result.data;
}

export const listAdminRoles = cache(async function listAdminRoles(token: string) {
  return adminCollection<AdminRole>(token, "/admin/roles");
});

/** @deprecated Prefer `listAdminRoles` — OpenAPI lists roles without pagination. */
export async function listAdminRolesPage(token: string) {
  return apiPage<AdminRole>("/admin/roles", { token });
}

export const getAdminRole = cache(async function getAdminRole(
  token: string,
  id: string,
) {
  return apiRequest<AdminRole>(`/admin/roles/${id}`, { token });
});

export function createAdminRole(
  token: string,
  input: {
    code: string;
    name: string;
    description?: string;
    permissionIds?: string[];
    isOrganizational?: boolean;
  },
) {
  return apiRequest<AdminRole>("/admin/roles", {
    method: "POST",
    token,
    body: input,
  });
}

export function updateAdminRole(
  token: string,
  id: string,
  input: {
    name?: string;
    description?: string;
    permissionIds?: string[];
    isOrganizational?: boolean;
  },
) {
  return apiRequest<AdminRole>(`/admin/roles/${id}`, {
    method: "PUT",
    token,
    body: input,
  });
}

export function deleteAdminRole(token: string, id: string) {
  return apiRequest<unknown>(`/admin/roles/${id}`, { method: "DELETE", token });
}

export const listAdminPermissions = cache(async function listAdminPermissions(
  token: string,
) {
  return adminCollection<AdminPermission>(token, "/admin/permissions");
});

export function createAdminPermission(
  token: string,
  input: {
    code: string;
    name: string;
    resource: string;
    action: string;
    description?: string;
    isSensitive?: boolean;
  },
) {
  return apiRequest<AdminPermission>("/admin/permissions", {
    method: "POST",
    token,
    body: input,
  });
}

export function listAdminReference(
  token: string,
  resource: AdminReferenceResource,
) {
  return apiListAll<AdminReferenceRow>(`/admin/reference/${resource}`, { token });
}

export function listAdminReferencePage(
  token: string,
  resource: AdminReferenceResource,
  filters: { page?: number; pageSize?: number; search?: string } = {},
) {
  return apiPage<AdminReferenceRow>(`/admin/reference/${resource}`, {
    token,
    query: filters,
  });
}

export function getAdminReference(
  token: string,
  resource: AdminReferenceResource,
  id: string,
) {
  return apiRequest<AdminReferenceRow>(`/admin/reference/${resource}/${id}`, {
    token,
  });
}

export function createAdminReference(
  token: string,
  resource:
    | "regions"
    | "zones"
    | "woredas"
    | "kebeles"
    | "goods-categories"
    | "marking-types"
    | "units-of-measure"
    | "languages"
    | "ports",
  input: Record<string, unknown>,
) {
  return apiRequest<AdminReferenceRow>(`/admin/reference/${resource}`, {
    method: "POST",
    token,
    body: input,
  });
}

export function updateAdminReference(
  token: string,
  resource:
    | "regions"
    | "zones"
    | "woredas"
    | "kebeles"
    | "goods-categories"
    | "marking-types"
    | "units-of-measure"
    | "languages"
    | "ports",
  id: string,
  input: Record<string, unknown>,
) {
  return apiRequest<AdminReferenceRow>(`/admin/reference/${resource}/${id}`, {
    method: "PUT",
    token,
    body: input,
  });
}

export function setRegionStatus(
  token: string,
  id: string,
  status: string,
) {
  return apiRequest<AdminReferenceRow>(`/admin/reference/regions/${id}/status`, {
    method: "POST",
    token,
    body: { status },
  });
}

export function setPortStatus(token: string, id: string, status: string) {
  return apiRequest<AdminReferenceRow>(`/admin/reference/ports/${id}/status`, {
    method: "POST",
    token,
    body: { status },
  });
}

export function listFeatureFlags(token: string) {
  return apiListAll<FeatureFlag>("/admin/feature-flags", { token });
}

export function upsertFeatureFlag(token: string, input: FeatureFlag) {
  return apiRequest<FeatureFlag>("/admin/feature-flags", {
    method: "PUT",
    token,
    body: input,
  });
}

export function setFeatureFlagStatus(
  token: string,
  id: string,
  status: string,
) {
  return apiRequest<FeatureFlag>(`/admin/feature-flags/${id}/status`, {
    method: "POST",
    token,
    body: { status },
  });
}

export function importAdminReference(
  token: string,
  input: { resource: string; rows: Record<string, unknown>[] },
) {
  return apiRequest<{ imported?: number; updated?: number }>(
    "/admin/reference/import",
    {
      method: "POST",
      token,
      body: input,
    },
  );
}

export function listSystemConfig(token: string) {
  return apiListAll<SystemConfig>("/admin/system-config", { token });
}

export function getSystemConfig(token: string, key: string) {
  return apiRequest<SystemConfig>(`/admin/system-config/${encodeURIComponent(key)}`, {
    token,
  });
}

export function upsertSystemConfig(
  token: string,
  input: {
    key: string;
    value?: unknown;
    environment?: string;
    description?: string;
    isSensitive?: boolean;
  },
) {
  return apiRequest<SystemConfig>("/admin/system-config", {
    method: "PUT",
    token,
    body: input,
  });
}

export function listConfigRevisions(token: string, key: string) {
  return apiListAll<ConfigRevision>(
    `/admin/system-config/${encodeURIComponent(key)}/revisions`,
    { token },
  );
}

export function rollbackSystemConfig(
  token: string,
  key: string,
  version: number,
) {
  return apiRequest<SystemConfig>(
    `/admin/system-config/${encodeURIComponent(key)}/rollback/${version}`,
    { method: "POST", token },
  );
}

export function listWorkflows(token: string) {
  return apiListAll<WorkflowDefinition>("/admin/workflows", { token });
}

export function upsertWorkflow(token: string, input: WorkflowDefinition) {
  return apiRequest<WorkflowDefinition>("/admin/workflows", {
    method: "PUT",
    token,
    body: input,
  });
}

export function listWorkflowInstances(token: string) {
  return apiListAll<WorkflowInstance>("/admin/workflow-instances", { token });
}

export function listJobSchedules(token: string) {
  return apiListAll<JobSchedule>("/admin/job-schedules", { token });
}

export function upsertJobSchedule(token: string, input: JobSchedule) {
  return apiRequest<JobSchedule>("/admin/job-schedules", {
    method: "PUT",
    token,
    body: input,
  });
}

export function listReportJobs(token: string) {
  return apiListAll<ReportJob>("/admin/report-jobs", { token });
}

export function cancelReportJob(token: string, id: string) {
  return apiRequest<ReportJob>(`/admin/report-jobs/${id}/cancel`, {
    method: "POST",
    token,
  });
}

export function listExternalSystems(token: string) {
  return apiListAll<ExternalSystem>("/admin/external-systems", { token });
}

export function upsertExternalSystem(
  token: string,
  input: {
    code: string;
    name: string;
    type: string;
    baseUrl?: string;
    enabled?: boolean;
    timeoutMs?: number;
    maxRetries?: number;
  },
) {
  return apiRequest<ExternalSystem>("/admin/external-systems", {
    method: "PUT",
    token,
    body: input,
  });
}

export function upsertExternalCredentials(
  token: string,
  id: string,
  input: {
    credentialType: string;
    secretRef: string;
    active?: boolean;
    validFrom?: string;
    validTo?: string;
  },
) {
  return apiRequest<unknown>(`/admin/external-systems/${id}/credentials`, {
    method: "PUT",
    token,
    body: input,
  });
}

export function listNotificationTemplates(token: string) {
  return apiListAll<NotificationTemplate>("/admin/notification-templates", {
    token,
  });
}

export function upsertNotificationTemplate(
  token: string,
  input: NotificationTemplate,
) {
  return apiRequest<NotificationTemplate>("/admin/notification-templates", {
    method: "PUT",
    token,
    body: input,
  });
}
