import "server-only";
import { apiListAll, apiPage, apiRequest } from "@/lib/api/client";
import {
  EDGE_GATEWAY_LOOKUP_LIMIT,
  edgeDeviceSchema,
  edgeGatewaySchema,
  listEdgeDevicesQuerySchema,
  listEdgeGatewaysQuerySchema,
  provisionEdgeGatewayInputSchema,
  registerEdgeDeviceInputSchema,
  type ListEdgeDevicesQuery,
  type ListEdgeGatewaysQuery,
  type ProvisionEdgeGatewayInputValue,
  type RegisterEdgeDeviceInputValue,
} from "@/features/edge/schemas";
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

function logEdgeParseFailure(scope: string, error: unknown) {
  console.error(`Edge ${scope} failed schema parse`, error);
}

function keepGateway(scope: string, gateway: EdgeGateway): EdgeGateway {
  const parsed = edgeGatewaySchema.safeParse(gateway);
  if (!parsed.success) {
    logEdgeParseFailure(scope, parsed.error.flatten());
  }
  return gateway;
}

function keepDevice(scope: string, device: EdgeDevice): EdgeDevice {
  const parsed = edgeDeviceSchema.safeParse(device);
  if (!parsed.success) {
    logEdgeParseFailure(scope, parsed.error.flatten());
  }
  return device;
}

export async function listEdgeGatewaysForFeature(
  token: string,
  filters: ListEdgeGatewaysQuery | Record<string, unknown>,
): Promise<Paginated<EdgeGateway>> {
  const query = listEdgeGatewaysQuerySchema.parse(filters);
  const page = await listEdgeGatewaysPage(token, query.organizationId, {
    page: query.page,
    pageSize: query.pageSize,
  });
  return {
    ...page,
    data: page.data.map((row) => keepGateway("gateway list row", row)),
  };
}

export async function listEdgeDevicesForFeature(
  token: string,
  filters: ListEdgeDevicesQuery | Record<string, unknown>,
): Promise<Paginated<EdgeDevice>> {
  const query = listEdgeDevicesQuerySchema.parse(filters);
  const page = await listEdgeDevicesPage(token, query.organizationId, {
    page: query.page,
    pageSize: query.pageSize,
  });
  return {
    ...page,
    data: page.data.map((row) => keepDevice("device list row", row)),
  };
}

export async function listEdgeGatewaysLookupForFeature(
  token: string,
  organizationId: string,
): Promise<EdgeGateway[]> {
  const page = await listEdgeGatewaysPage(token, organizationId, {
    page: 1,
    pageSize: EDGE_GATEWAY_LOOKUP_LIMIT,
  });
  return page.data.map((row) => keepGateway("gateway lookup row", row));
}

export async function listEdgeDevicesLookupForFeature(
  token: string,
  organizationId: string,
): Promise<EdgeDevice[]> {
  const rows = await listEdgeDevices(token, organizationId);
  return rows.map((row) => keepDevice("device lookup row", row));
}

export async function getEdgeGatewayForFeature(
  token: string,
  id: string,
): Promise<EdgeGateway> {
  const gateway = await getEdgeGateway(token, id);
  return keepGateway("gateway detail", gateway);
}

export function provisionEdgeGatewayForFeature(
  token: string,
  input: ProvisionEdgeGatewayInputValue,
) {
  return provisionEdgeGateway(token, provisionEdgeGatewayInputSchema.parse(input));
}

export function registerEdgeDeviceForFeature(
  token: string,
  input: RegisterEdgeDeviceInputValue,
) {
  return registerEdgeDevice(token, registerEdgeDeviceInputSchema.parse(input));
}

