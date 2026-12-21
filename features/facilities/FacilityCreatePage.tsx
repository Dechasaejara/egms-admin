import "server-only";

import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { getRegions } from "@/lib/api/reference";
import type { AuthUser } from "@/lib/api/types";
import { CreateFacilityForm } from "@/features/facilities/forms/CreateFacilityForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { canCreateFacility, canReadFacility } from "@/lib/auth/permissions";
import { t, type Locale } from "@/lib/i18n";
import { query, queryPublic, type FeatureResult } from "@/lib/query";
import type { GeoNode, Organization } from "@/lib/api/types";
import type { QueryResult } from "@/lib/query";

type FacilityCreateModel = {
  regions: GeoNode[];
  organizations: QueryResult<Organization[]>;
};

async function loadFacilityCreateModel(
  actor: AuthUser,
): Promise<FeatureResult<FacilityCreateModel>> {
  if (!canReadFacility(actor) || !canCreateFacility(actor)) {
    return { kind: "forbidden" };
  }
  const [regions, organizations] = await Promise.all([
    queryPublic(() => getRegions()),
    query((token) => listOrganizationsForScopePicker(token)),
  ]);
  if (!regions.ok) {
    return { kind: "error", error: regions.error };
  }
  return {
    kind: "ok",
    data: {
      regions: regions.data,
      organizations,
    },
  };
}

export async function FacilityCreatePage({
  locale,
  actor,
}: {
  locale: Locale;
  actor: AuthUser;
}) {
  const model = await loadFacilityCreateModel(actor);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "facilities.add")}
        description={t(locale, "facilities.platformDescription")}
      />
      <PageListShell>
        <CreateFacilityForm
          locale={locale}
          organizations={model.data.organizations}
          regions={model.data.regions}
        />
      </PageListShell>
    </>
  );
}
