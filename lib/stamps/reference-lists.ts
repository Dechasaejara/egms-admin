import "server-only";

import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { listFacilities } from "@/lib/api/facilities";
import { listProducts } from "@/lib/api/products";
import { getMarkingTypes, getPorts } from "@/lib/api/reference";

const REVALIDATE_SECONDS = 90;

function tokenTag(token: string) {
  return createHash("sha256").update(token).digest("hex").slice(0, 16);
}

/** Org facilities for stamp grids — short TTL to cut repeat GETs on nav/refresh. */
export const readCachedOrgFacilities = cache(async (token: string, organizationId: string) => {
  const tag = tokenTag(token);
  return unstable_cache(
    async () => listFacilities(token, organizationId),
    ["stamp-facilities", organizationId, tag],
    { revalidate: REVALIDATE_SECONDS },
  )();
});

export const readCachedOrgProducts = cache(async (token: string, organizationId: string) => {
  const tag = tokenTag(token);
  return unstable_cache(
    async () => listProducts(token, organizationId),
    ["stamp-products", organizationId, tag],
    { revalidate: REVALIDATE_SECONDS },
  )();
});

export const readCachedMarkingTypes = cache(async (token: string) => {
  const tag = tokenTag(token);
  return unstable_cache(
    async () => getMarkingTypes(token),
    ["stamp-marking-types", tag],
    { revalidate: REVALIDATE_SECONDS },
  )();
});

export const readCachedPorts = cache(async () => {
  return unstable_cache(async () => getPorts(), ["stamp-ports"], {
    revalidate: REVALIDATE_SECONDS,
  })();
});