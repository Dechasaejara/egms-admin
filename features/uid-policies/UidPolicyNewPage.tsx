import "server-only";

import { getMarkingTypes } from "@/lib/api/reference";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import type {
  AuthUser,
  Organization,
  Product,
  ReferenceItem,
} from "@/lib/api/types";
import { UidPolicyForm } from "@/features/uid-policies/forms/UidPolicyForm";
import { canCreateUid, canReadUid } from "@/lib/auth/permissions";
import { listActiveUidPoliciesForFeature } from "@/features/uid-policies/api";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { t, type Locale } from "@/lib/i18n";
import { listProducts } from "@/lib/api/products";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query, type FeatureResult, type QueryResult } from "@/lib/query";
import {
  defaultUidPolicyValues,
  pickUidPolicy,
  uidPoliciesForScope,
} from "@/lib/uid-policy";
import type { UidPolicyFormValues } from "@/features/uid-policies/forms/UidPolicyForm";

type UidPolicyNewModel = {
  values: UidPolicyFormValues;
  markingTypes: QueryResult<ReferenceItem[]>;
  organizations: QueryResult<Organization[]>;
  products: QueryResult<Product[]>;
};

async function loadUidPolicyNewModel(
  actor: AuthUser,
): Promise<FeatureResult<UidPolicyNewModel>> {
  if (!canReadUid(actor) || !canCreateUid(actor)) {
    return { kind: "forbidden" };
  }

  const organizationId = await resolveOrganizationScope();
  const [activePolicies, markingTypes, organizations, products] =
    await Promise.all([
      query((token) => listActiveUidPoliciesForFeature(token)),
      query((token) => getMarkingTypes(token)),
      query((token) => listOrganizationsForScopePicker(token)),
      organizationId
        ? query((token) => listProducts(token, organizationId, { status: "ACTIVE" }))
        : Promise.resolve({ ok: true as const, data: [] as Product[] }),
    ]);

  if (!markingTypes.ok) return { kind: "error", error: markingTypes.error };
  if (!products.ok) return { kind: "error", error: products.error };

  const live = pickUidPolicy(
    uidPoliciesForScope(
      activePolicies.ok ? activePolicies.data : [],
      organizationId,
    ),
  );

  return {
    kind: "ok",
    data: {
      values: defaultUidPolicyValues(live),
      markingTypes,
      organizations,
      products,
    },
  };
}

export async function UidPolicyNewPage({
  locale,
  actor,
}: {
  locale: Locale;
  actor: AuthUser;
}) {
  const model = await loadUidPolicyNewModel(actor);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "uid.createTitle")}
        description={t(locale, "uid.createBody")}
      />
      <PageListShell>
        <UidPolicyForm
          locale={locale}
          values={model.data.values}
          markingTypes={model.data.markingTypes}
          organizations={model.data.organizations}
          products={model.data.products}
        />
      </PageListShell>
    </>
  );
}
