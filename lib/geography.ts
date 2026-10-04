import "server-only";

import { getKebeles, getRegions, getWoredas, getZones } from "@/lib/api/reference";
import type { GeoNode } from "@/lib/api/types";
import { query } from "@/lib/query";

export type GeoIds = {
  regionId?: string;
  zoneId?: string;
  woredaId?: string;
  kebeleId?: string;
};

export type GeoPath = {
  region?: GeoNode;
  zone?: GeoNode;
  woreda?: GeoNode;
  kebele?: GeoNode;
};

function findNode(nodes: GeoNode[] | undefined, id?: string) {
  if (!id || !nodes) return undefined;
  return nodes.find((node) => node.id === id);
}

export async function resolveGeography(ids: GeoIds): Promise<GeoPath> {
  const { regionId, zoneId, woredaId, kebeleId } = ids;
  const [regions, zones, woredas, kebeles] = await Promise.all([
    regionId ? query((token) => getRegions(token)) : Promise.resolve(null),
    regionId && zoneId
      ? query((token) => getZones(regionId, token))
      : Promise.resolve(null),
    zoneId && woredaId
      ? query((token) => getWoredas(zoneId, token))
      : Promise.resolve(null),
    woredaId && kebeleId
      ? query((token) => getKebeles(woredaId, token))
      : Promise.resolve(null),
  ]);

  return {
    region: regions?.ok ? findNode(regions.data, regionId) : undefined,
    zone: zones?.ok ? findNode(zones.data, zoneId) : undefined,
    woreda: woredas?.ok ? findNode(woredas.data, woredaId) : undefined,
    kebele: kebeles?.ok ? findNode(kebeles.data, kebeleId) : undefined,
  };
}
