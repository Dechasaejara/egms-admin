import "server-only";

import type { AuthUser } from "@/lib/api/types";
import { StampOpsPanel } from "@/features/stamps/components/StampOpsPanel";
import { stampOrderCreateGrid } from "@/features/stamps/forms/stampOrderCreateGrid";
import { CreateModal } from "@/components/ui/CreateModal";
import { PageEmptyState, PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import {
  getMarkingTypes,
  getPorts,
  listAllFacilities,
  listAllProducts,
  listOrganizationsForScopePicker,
  listProductionStampsForFeature,
} from "@/features/production/api";
import {
  parseListProductionQuery,
  safeParseListProductionQuery,
} from "@/features/production/schemas";
import { canManageStamps, canReadStamps } from "@/lib/auth/permissions";
import { t, type Locale } from "@/lib/i18n";
import { buildStampGridLookups } from "@/lib/stamp-grid";
import { query, queryPublic } from "@/lib/query";

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export async function ProductionPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  if (!canReadStamps(actor) && !canManageStamps(actor)) {
    return <ForbiddenState locale={locale} />;
  }

  const parsedQuery = safeParseListProductionQuery({
    organizationId: one(params.organizationId),
    status: one(params.status),
    page: one(params.page),
    pageSize: one(params.pageSize),
    limit: one(params.limit),
  });
  const urlQuery = parsedQuery.success
    ? parsedQuery.data
    : parseListProductionQuery({});

  const [stamps, facilities, organizations, products, markingTypes, portsResult] =
    await Promise.all([
      query((token) => listProductionStampsForFeature(token, urlQuery)),
      query((token) => listAllFacilities(token)),
      query((token) => listOrganizationsForScopePicker(token)),
      query((token) => listAllProducts(token)),
      query((token) => getMarkingTypes(token)),
      queryPublic(() => getPorts()),
    ]);
  if (!stamps.ok) {
    return <PageFailure locale={locale} error={stamps.error} />;
  }

  const stampLookups = buildStampGridLookups({
    organizations: organizations.ok ? organizations.data : [],
    products: products.ok ? products.data : [],
    facilities: facilities.ok ? facilities.data : [],
  });
  const stampOrderCreate = stampOrderCreateGrid({
    locale,
    user: actor,
    organizations,
    facilities: facilities.ok ? facilities.data : [],
    products: products.ok ? products.data : [],
    markingTypes,
    ports: portsResult.ok ? portsResult.data : [],
  });

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "production.title")}
        description={t(locale, "production.platformDescription")}
        createAction={
          !stamps.data.length && stampOrderCreate ? (
            <CreateModal
              locale={locale}
              label={stampOrderCreate.label}
              title={stampOrderCreate.title}
              description={stampOrderCreate.description}
            >
              {stampOrderCreate.form}
            </CreateModal>
          ) : undefined
        }
      />
      <PageListShell>
        {stamps.data.length ? (
          <StampOpsPanel
            locale={locale}
            stamps={stamps.data}
            facilities={facilities.ok ? facilities.data : []}
            lookups={stampLookups}
            allowedKinds={["affix", "activate"]}
            canManage={canManageStamps(actor)}
            create={stampOrderCreate}
          />
        ) : (
          <PageEmptyState icon="stamp">{t(locale, "production.empty")}</PageEmptyState>
        )}
      </PageListShell>
    </>
  );
}
