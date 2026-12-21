import "server-only";

import { getGoodsCategories, getUnitsOfMeasure } from "@/lib/api/reference";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { CreateProductForm } from "@/features/catalog/forms/CreateProductForm";
import type {
  AuthUser,
  Organization,
  ReferenceItem,
  UnitOfMeasure,
} from "@/lib/api/types";
import { canCreateProduct, canReadProduct } from "@/lib/auth/permissions";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { t, type Locale } from "@/lib/i18n";
import { query, type FeatureResult, type QueryResult } from "@/lib/query";

type ProductNewModel = {
  organizations: QueryResult<Organization[]>;
  categories: ReferenceItem[];
  units: UnitOfMeasure[];
};

async function loadProductNewModel(
  actor: AuthUser,
): Promise<FeatureResult<ProductNewModel>> {
  if (!canReadProduct(actor) || !canCreateProduct(actor)) {
    return { kind: "forbidden" };
  }

  const [categories, units, organizations] = await Promise.all([
    query((token) => getGoodsCategories(token)),
    query((token) => getUnitsOfMeasure(token)),
    query((token) => listOrganizationsForScopePicker(token)),
  ]);
  if (!categories.ok) {
    return { kind: "error", error: categories.error };
  }
  if (!units.ok) {
    return { kind: "error", error: units.error };
  }

  return {
    kind: "ok",
    data: {
      organizations,
      categories: categories.data,
      units: units.data,
    },
  };
}

export async function ProductNewPage({
  locale,
  actor,
}: {
  locale: Locale;
  actor: AuthUser;
}) {
  const model = await loadProductNewModel(actor);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "catalog.register")}
        description={t(locale, "catalog.scopedDescription")}
      />
      <PageListShell>
        <CreateProductForm
          locale={locale}
          organizations={model.data.organizations}
          categories={model.data.categories}
          units={model.data.units}
        />
      </PageListShell>
    </>
  );
}
