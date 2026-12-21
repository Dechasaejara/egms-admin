import "server-only";

import {
  getEdgeDevice,
  getEdgeGateway,
  listEdgeDevices,
  listEdgeDevicesPage,
  listEdgeGatewaysPage,
  provisionEdgeGateway,
  registerEdgeDevice,
} from "@/lib/api/edge";
import type { EdgeDevice, EdgeGateway, Paginated } from "@/lib/api/types";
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

export async function getEdgeDeviceForFeature(
  token: string,
  id: string,
): Promise<EdgeDevice> {
  const device = await getEdgeDevice(token, id);
  return keepDevice("device detail", device);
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

export {
  activateEdgeGateway,
  getEdgeDevice,
  getEdgeGateway,
  listEdgeDevices,
  listEdgeDevicesPage,
  listEdgeGateways,
  listEdgeGatewaysPage,
  provisionEdgeGateway,
  registerEdgeDevice,
  revokeEdgeDevice,
  rotateEdgeDeviceKey,
  rotateEdgeGatewayKey,
  suspendEdgeDevice,
  suspendEdgeGateway,
} from "@/lib/api/edge";
