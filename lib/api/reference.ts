import "server-only";
import { apiList, apiListAll, apiRequest } from "@/lib/api/client";
import type { GeoNode, ReferenceItem, UnitOfMeasure } from "@/lib/api/types";

const CACHE = {
  cache: "force-cache" as RequestCache,
  next: { revalidate: 300, tags: ["reference"] },
};

export async function getGoodsCategories(token?: string) {
  const all = await apiListAll<ReferenceItem>("/reference/goods-categories", {
    token,
    ...CACHE,
  });
  return all.filter((c) => c.isExciseable !== false && c.status !== "INACTIVE");
}

export function getRootGoodsCategories(token?: string) {
  return apiListAll<ReferenceItem>("/reference/goods-categories/root", {
    token,
    ...CACHE,
  });
}

export function getUnitsOfMeasure(token?: string) {
  return apiListAll<UnitOfMeasure>("/reference/units-of-measure", {
    token,
    ...CACHE,
  });
}

export function getMarkingTypes(token?: string) {
  return apiListAll<ReferenceItem>("/reference/marking-types", { token, ...CACHE });
}

export function getPorts(token?: string) {
  return apiListAll<ReferenceItem>("/reference/ports", { token, ...CACHE });
}

/** Shell locale switcher — one page, not apiListAll drain. */
export function getLanguages(token?: string) {
  return apiList<ReferenceItem>("/reference/languages", {
    token,
    query: { page: 1, pageSize: 100 },
    ...CACHE,
  });
}

export function getRegions(token?: string) {
  return apiListAll<GeoNode>("/reference/geography/regions", { token, ...CACHE });
}

export function getZones(regionId: string, token?: string) {
  return apiListAll<GeoNode>(`/reference/geography/regions/${regionId}/zones`, {
    token,
    ...CACHE,
  });
}

export function getWoredas(zoneId: string, token?: string) {
  return apiListAll<GeoNode>(`/reference/geography/zones/${zoneId}/woredas`, {
    token,
    ...CACHE,
  });
}

export function getKebeles(woredaId: string, token?: string) {
  return apiListAll<GeoNode>(`/reference/geography/woredas/${woredaId}/kebeles`, {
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
