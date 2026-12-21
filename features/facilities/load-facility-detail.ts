import "server-only";

import {
  FACILITY_NESTED_LIST_LIMIT,
  getFacilityForFeature,
} from "@/features/facilities/api";
import { getOrganization } from "@/lib/api/organizations";
import { listProductionLinesPage } from "@/lib/api/production-lines";
import type {
  AuthUser,
  Facility,
  Organization,
  ProductionLine,
} from "@/lib/api/types";
import {
  canApproveFacility,
  canCreateProductionLine,
  canReadFacility,
  canUpdateFacility,
} from "@/lib/auth/permissions";
import {
  query,
  queryRecord,
  type FeatureResult,
  type QueryResult,
} from "@/lib/query";

export type FacilityDetailModel = {
  facility: Facility;
  organization: QueryResult<Organization> | null;
  productionLines: QueryResult<ProductionLine[]>;
  canUpdate: boolean;
  canApprove: boolean;
  canCreateLine: boolean;
};

export async function loadFacilityDetailModel(
  id: string,
  actor: AuthUser,
): Promise<FeatureResult<FacilityDetailModel>> {
  if (!canReadFacility(actor)) {
    return { kind: "forbidden" };
  }

  const facility = await queryRecord((token) => getFacilityForFeature(token, id));
  if (!facility.ok) {
    return { kind: "error", error: facility.error };
  }

  const site = facility.data;
  const [organization, productionLinesPage] = await Promise.all([
    site.organizationId
      ? queryRecord((token) => getOrganization(token, site.organizationId))
      : Promise.resolve(null),
    query((token) =>
      listProductionLinesPage(token, id, {
        page: 1,
        pageSize: FACILITY_NESTED_LIST_LIMIT,
      }),
    ),
  ]);

  const productionLines: QueryResult<ProductionLine[]> = productionLinesPage.ok
    ? { ok: true, data: productionLinesPage.data.data }
    : productionLinesPage;

  return {
    kind: "ok",
    data: {
      facility: site,
      organization,
      productionLines,
      canUpdate: canUpdateFacility(actor),
      canApprove: canApproveFacility(actor),
      canCreateLine: canCreateProductionLine(actor),
    },
  };
}
