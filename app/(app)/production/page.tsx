import { getMarkingTypes, getPorts } from "@/lib/api/reference";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import {
  listAllFacilities,
  listAllProducts,
  listAllStamps,
} from "@/lib/platform-lists";
import { StampOpsPanel } from "@/components/forms/StampOpsPanel";
import { stampOrderCreateGrid } from "@/components/forms/stampOrderCreateGrid";
import { CreateModal } from "@/components/ui/CreateModal";
import { PageEmptyState, PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { canManageStamps } from "@/lib/auth/permissions";
import { t } from "@/lib/i18n";
import { buildStampGridLookups } from "@/lib/stamp-grid";
import { query, queryPublic } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ProductionPage() {
  const { locale, session } = await loadPageBootstrap();
  const { user } = session;
    const [delivered, affixed, facilities, organizations, products, markingTypes, portsResult] =
    await Promise.all([
      query((token) => listAllStamps(token, { status: "DELIVERED" })),
      query((token) => listAllStamps(token, { status: "AFFIXED" })),
      query((token) => listAllFacilities(token)),
      query((token) => listOrganizationsForScopePicker(token)),
      query((token) => listAllProducts(token)),
      query((token) => getMarkingTypes(token)),
      queryPublic(() => getPorts()),
    ]);
  if (!delivered.ok) {
    return <PageFailure locale={locale} error={delivered.error} />;
  }
  if (!affixed.ok) {
    return <PageFailure locale={locale} error={affixed.error} />;
  }
  const stamps = [...delivered.data, ...affixed.data];
  const stampLookups = buildStampGridLookups({
    organizations: organizations.ok ? organizations.data : [],
    products: products.ok ? products.data : [],
    facilities: facilities.ok ? facilities.data : [],
  });
  const stampOrderCreate = stampOrderCreateGrid({
    locale,
    user,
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
          !stamps.length && stampOrderCreate ? (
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
      {stamps.length ? (
        <StampOpsPanel
          locale={locale}
          stamps={stamps}
          facilities={facilities.ok ? facilities.data : []}
          lookups={stampLookups}
          allowedKinds={["affix", "activate"]}
          canManage={canManageStamps(user)}
          create={stampOrderCreate}
        />
      ) : (
        <PageEmptyState icon="stamp">{t(locale, "production.empty")}</PageEmptyState>
      )}
      </PageListShell>
    </>
  );
}
