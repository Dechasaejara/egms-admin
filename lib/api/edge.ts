import "server-only";
import { apiListAll, apiRequest } from "@/lib/api/client";
import type { EdgeDevice, EdgeGateway, IntegrationRequest } from "@/lib/api/types";

export function listEdgeGateways(token: string, organizationId: string) {
  return apiListAll<EdgeGateway>(
    `/organizations/${organizationId}/edge-gateways`,
    { token },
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
