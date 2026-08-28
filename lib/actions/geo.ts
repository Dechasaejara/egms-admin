"use server";

import { getKebeles, getWoredas, getZones } from "@/lib/api/reference";
import { getSession } from "@/lib/dal";
import {
  rethrowIfNext,
  toQueryFailure,
  type QueryResult,
} from "@/lib/query";
import type { GeoNode } from "@/lib/api/types";

async function loadGeo(
  fn: (token?: string) => Promise<GeoNode[]>,
): Promise<QueryResult<GeoNode[]>> {
  try {
    const session = await getSession();
    return { ok: true, data: await fn(session?.token) };
  } catch (error) {
    rethrowIfNext(error);
    return { ok: false, error: toQueryFailure(error) };
  }
}

export async function loadZonesAction(regionId: string) {
  return loadGeo((token) => getZones(regionId, token));
}

export async function loadWoredasAction(zoneId: string) {
  return loadGeo((token) => getWoredas(zoneId, token));
}

export async function loadKebelesAction(woredaId: string) {
  return loadGeo((token) => getKebeles(woredaId, token));
}
