import "server-only";
import { apiListAll, apiPage, apiRequest } from "@/lib/api/client";
import type {
  EdgeDevice,
  EdgeGateway,
  IntegrationRequest,
  Paginated,
} from "@/lib/api/types";

export function listEdgeGateways(token: string, organizationId: string) {
  return apiListAll<EdgeGateway>(
    `/organizations/${organizationId}/edge-gateways`,
    { token },
  );
}

export function listEdgeGatewaysPage(
  token: string,
  organizationId: string,
  filters: { page?: number; pageSize?: number } = {},
): Promise<Paginated<EdgeGateway>> {
  return apiPage<EdgeGateway>(
    `/organizations/${organizationId}/edge-gateways`,
    {
      token,
      query: {
        page: filters.page,
        limit: filters.pageSize,
      },
    },
  );
}

export function getEdgeGateway(token: string, id: string) {
  return apiRequest<EdgeGateway>(`/admin/edge-gateways/${id}`, { token });
}

export function provisionEdgeGateway(
  token: string,
  input: {
    organizationId: string;
    facilityId: string;
    gatewayCode: string;
    hardwareSerial: string;
  },
) {
  return apiRequest<EdgeGateway>("/admin/edge-gateways", {
    method: "POST",
    token,
    body: input,
  });
}

export function rotateEdgeGatewayKey(token: string, id: string) {
  return apiRequest<EdgeGateway>(`/admin/edge-gateways/${id}/rotate-key`, {
    method: "POST",
    token,
  });
}

export function suspendEdgeGateway(token: string, id: string) {
  return apiRequest<EdgeGateway>(`/admin/edge-gateways/${id}/suspend`, {
    method: "POST",
    token,
  });
}

export function activateEdgeGateway(token: string, id: string) {
  return apiRequest<EdgeGateway>(`/admin/edge-gateways/${id}/activate`, {
    method: "POST",
    token,
  });
}

export function listEdgeDevices(token: string, organizationId: string) {
  return apiListAll<EdgeDevice>(`/organizations/${organizationId}/edge-devices`, {
    token,
  });
}

export function listEdgeDevicesPage(
  token: string,
  organizationId: string,
  filters: { page?: number; pageSize?: number } = {},
): Promise<Paginated<EdgeDevice>> {
  return apiPage<EdgeDevice>(`/organizations/${organizationId}/edge-devices`, {
    token,
    query: {
      page: filters.page,
      limit: filters.pageSize,
    },
  });
}

export function getEdgeDevice(token: string, id: string) {
  return apiRequest<EdgeDevice>(`/admin/edge-devices/${id}`, { token });
}

export function registerEdgeDevice(
  token: string,
  input: {
    organizationId: string;
    facilityId: string;
    deviceCode: string;
    type: string;
    edgeGatewayId?: string;
    productionLineId?: string;
  },
) {
  return apiRequest<EdgeDevice>("/admin/edge-devices", {
    method: "POST",
    token,
    body: input,
  });
}

export function rotateEdgeDeviceKey(token: string, id: string) {
  return apiRequest<EdgeDevice>(`/admin/edge-devices/${id}/rotate-key`, {
    method: "POST",
    token,
  });
}

export function suspendEdgeDevice(token: string, id: string) {
  return apiRequest<EdgeDevice>(`/admin/edge-devices/${id}/suspend`, {
    method: "POST",
    token,
  });
}

export function revokeEdgeDevice(token: string, id: string) {
  return apiRequest<EdgeDevice>(`/admin/edge-devices/${id}/revoke`, {
    method: "POST",
    token,
  });
}

export function listIntegrationRequests(token: string) {
  return apiListAll<IntegrationRequest>("/admin/integration-requests", { token });
}

export function listIntegrationRequestsPage(
  token: string,
  filters: { page?: number; pageSize?: number } = {},
): Promise<Paginated<IntegrationRequest>> {
  return apiPage<IntegrationRequest>("/admin/integration-requests", {
    token,
    query: {
      page: filters.page,
      limit: filters.pageSize,
    },
  });
}
