import "server-only";

import { getMarkingTypes, getPorts } from "@/lib/api/reference";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import {
  listAllFacilities,
  listAllProducts,
  listAllStamps,
} from "@/lib/platform-lists";
import type { Stamp } from "@/lib/api/types";
import {
  PRODUCTION_STAMP_STATUSES,
  listProductionQuerySchema,
  type ListProductionQuery,
} from "@/features/production/schemas";

export async function listProductionStampsForFeature(
  token: string,
  filters: ListProductionQuery | Record<string, unknown> = {},
): Promise<Stamp[]> {
  const query = listProductionQuerySchema.parse(filters);
  const statuses = query.status
    ? [query.status]
    : [...PRODUCTION_STAMP_STATUSES];
  const pages = await Promise.all(
    statuses.map((status) =>
      listAllStamps(token, {
        organizationId: query.organizationId,
        status,
      }),
    ),
  );
  return pages.flat();
}

export {
  getMarkingTypes,
  getPorts,
  listAllFacilities,
  listAllProducts,
  listAllStamps,
  listOrganizationsForScopePicker,
};
