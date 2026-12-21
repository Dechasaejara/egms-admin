import "server-only";

import type { AuthUser } from "@/lib/api/types";
import { canCreateOrganization } from "@/lib/auth/permissions";
import { loadOnboardingLookups } from "@/features/onboarding/api";
import { CreateOrganizationForm } from "@/features/organizations/forms/CreateOrganizationForm";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { t, type Locale } from "@/lib/i18n";
import { queryPublic, type FeatureResult } from "@/lib/query";
import type { GeoNode, OrganizationType } from "@/lib/api/types";

type OnboardingModel = {
  regions: GeoNode[];
  organizationTypes?: OrganizationType[];
};

async function loadOnboardingModel(
  actor: AuthUser,
): Promise<FeatureResult<OnboardingModel>> {
  if (!canCreateOrganization(actor)) return { kind: "forbidden" };

  const lookups = await queryPublic(() => loadOnboardingLookups());
  if (!lookups.ok) return { kind: "error", error: lookups.error };

  return {
    kind: "ok",
    data: {
      regions: lookups.data.regions,
      organizationTypes: lookups.data.organizationTypes,
    },
  };
}

export async function OnboardingPage({
  locale,
  actor,
}: {
  locale: Locale;
  actor: AuthUser;
}) {
  const model = await loadOnboardingModel(actor);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        icon="org"
        title={t(locale, "orgs.onboardTitle")}
        description={t(locale, "orgs.onboardBody")}
      />
      <PageListShell>
        <CreateOrganizationForm
          locale={locale}
          regions={model.data.regions}
          organizationTypes={model.data.organizationTypes}
        />
      </PageListShell>
    </>
  );
}
