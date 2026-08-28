import "server-only";
import { apiList, apiRequest } from "@/lib/api/client";
import type { GeoNode, ReferenceItem, UnitOfMeasure } from "@/lib/api/types";

const CACHE = {
  cache: "force-cache" as RequestCache,
  next: { revalidate: 300, tags: ["reference"] },
};

export async function getGoodsCategories(token?: string) {
  const all = await apiList<ReferenceItem>("/reference/goods-categories", {
    token,
    ...CACHE,
  });
  return all.filter((c) => c.isExciseable !== false && c.status !== "INACTIVE");
}

export function getRootGoodsCategories(token?: string) {
  return apiList<ReferenceItem>("/reference/goods-categories/root", {
    token,
    ...CACHE,
  });
}

export function getUnitsOfMeasure(token?: string) {
  return apiList<UnitOfMeasure>("/reference/units-of-measure", {
    token,
    ...CACHE,
  });
}

export function getMarkingTypes(token?: string) {
  return apiList<ReferenceItem>("/reference/marking-types", { token, ...CACHE });
}

export function getLanguages(token?: string) {
  return apiList<ReferenceItem>("/reference/languages", { token, ...CACHE });
}

export function getRegions(token?: string) {
  return apiList<GeoNode>("/reference/geography/regions", { token, ...CACHE });
}

export function getZones(regionId: string, token?: string) {
  return apiList<GeoNode>(`/reference/geography/regions/${regionId}/zones`, {
    token,
    ...CACHE,
  });
}

export function getWoredas(zoneId: string, token?: string) {
  return apiList<GeoNode>(`/reference/geography/zones/${zoneId}/woredas`, {
    token,
    ...CACHE,
  });
}

export function getKebeles(woredaId: string, token?: string) {
  return apiList<GeoNode>(`/reference/geography/woredas/${woredaId}/kebeles`, {
    token,
    ...CACHE,
  });
}

export function getKebele(id: string, token?: string) {
  return apiRequest<GeoNode>(`/reference/geography/kebeles/${id}`, {
    token,
    ...CACHE,
  });
}
