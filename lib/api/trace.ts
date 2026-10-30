import "server-only";
import { apiListAllOrEmpty, apiRequest } from "@/lib/api/client";
import type { Shipment, StampTimelineEntry, TraceEntity } from "@/lib/api/types";

export function listTraceEntities(token: string, organizationId: string) {
  return apiListAllOrEmpty<TraceEntity>(
    `/organizations/${organizationId}/trace/entities`,
    { token },
  );
}

export function listShipments(token: string, organizationId: string) {
  return apiListAllOrEmpty<Shipment>(
    `/organizations/${organizationId}/trace/shipments`,
    { token },
  );
}

export function createTraceEntity(
  token: string,
  organizationId: string,
  input: { entityType: string; externalIdentifier: string; facilityId?: string },
) {
  return apiRequest<TraceEntity>(
    `/organizations/${organizationId}/trace/entities`,
    { method: "POST", token, body: input },
  );
}

export function getTraceEntity(token: string, organizationId: string, id: string) {
  return apiRequest<TraceEntity>(
    `/organizations/${organizationId}/trace/entities/${id}`,
    { token },
  );
}

export function packTraceEntity(
  token: string,
  organizationId: string,
  id: string,
  input: { stampIds?: string[]; childEntityIds?: string[] },
) {
  return apiRequest<TraceEntity>(
    `/organizations/${organizationId}/trace/entities/${id}/pack`,
    { method: "POST", token, body: input },
  );
}

export function unpackTraceEntity(
  token: string,
  organizationId: string,
  id: string,
  input: { stampIds?: string[]; childEntityIds?: string[] },
) {
  return apiRequest<TraceEntity>(
    `/organizations/${organizationId}/trace/entities/${id}/unpack`,
    { method: "POST", token, body: input },
  );
}

export function sealTraceEntity(token: string, organizationId: string, id: string) {
  return apiRequest<TraceEntity>(
    `/organizations/${organizationId}/trace/entities/${id}/seal`,
    { method: "POST", token },
  );
}

export function createShipment(
  token: string,
  organizationId: string,
  input: {
    sourceFacilityId?: string;
    destinationFacilityId?: string;
    destinationName?: string;
  },
) {
  return apiRequest<Shipment>(`/organizations/${organizationId}/trace/shipments`, {
    method: "POST",
    token,
    body: input,
  });
}

export function getShipment(token: string, organizationId: string, id: string) {
  return apiRequest<Shipment>(
    `/organizations/${organizationId}/trace/shipments/${id}`,
    { token },
  );
}

export function allocateShipment(
  token: string,
  organizationId: string,
  id: string,
  entityIds: string[],
) {
  return apiRequest<Shipment>(
    `/organizations/${organizationId}/trace/shipments/${id}/allocate`,
    { method: "POST", token, body: { entityIds } },
  );
}

export function dispatchShipment(token: string, organizationId: string, id: string) {
  return apiRequest<Shipment>(
    `/organizations/${organizationId}/trace/shipments/${id}/dispatch`,
    { method: "POST", token },
  );
}

export function receiveShipment(token: string, organizationId: string, id: string) {
  return apiRequest<Shipment>(
    `/organizations/${organizationId}/trace/shipments/${id}/receive`,
    { method: "POST", token },
  );
}

export function getStampTimeline(token: string, stampId: string) {
  return apiRequest<StampTimelineEntry[] | { data?: StampTimelineEntry[] }>(
    `/stamps/${stampId}/timeline`,
    { token },
  );
}

export function getStampEvents(token: string, stampId: string) {
  return apiRequest<StampTimelineEntry[] | { data?: StampTimelineEntry[] }>(
    `/stamps/${stampId}/events`,
    { token },
  );
}
