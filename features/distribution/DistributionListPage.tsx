import "server-only";

import type { AuthUser, DistributionPartner, Organization } from "@/lib/api/types";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { getRegions } from "@/lib/api/reference";
import {
  canCreateDistribution,
  canReadDistribution,
  canUpdateDistribution,
} from "@/lib/auth/permissions";
import { listDistributionPartnersForFeature } from "@/features/distribution/api";
import { CreateDistributionPartnerForm } from "@/features/distribution/forms/CreateDistributionPartnerForm";
import { EditDistributionPartnerForm } from "@/features/distribution/forms/EditDistributionPartnerForm";
import { parseDistributionListUrlQuery } from "@/features/distribution/list-query";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  ForbiddenState,
  PageFailure,
  SectionFailure,
} from "@/components/ui/QueryState";
import { ServerListToolbar } from "@/components/ui/ServerListToolbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DISTRIBUTION_PARTNER_STATUSES } from "@/features/distribution/schemas";
import { statusLabel, t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { toServerPagination } from "@/lib/list-pagination";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query, type FeatureResult, type QueryResult } from "@/lib/query";
import type { ReferenceItem } from "@/lib/api/types";

type DistributionListModel = {
  organizationId?: string;
  organizations: QueryResult<Organization[]>;
  regions: ReferenceItem[];
  partners: DistributionPartner[];
  canCreate: boolean;
  canUpdate: boolean;
  serverPagination?: ReturnType<typeof toServerPagination>;
  pageSize: number;
  status?: string;
};

async function loadDistributionListModel(
  actor: AuthUser,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<DistributionListModel>> {
  if (!canReadDistribution(actor)) return { kind: "forbidden" };

  const urlQuery = parseDistributionListUrlQuery(params);
  const organizationId = await resolveOrganizationScope(urlQuery.organizationId);
  const [organizations, regions] = await Promise.all([
    query((token) => listOrganizationsForScopePicker(token)),
    query((token) => getRegions(token)),
  ]);
  const partners = organizationId
    ? await query((token) =>
        listDistributionPartnersForFeature(token, organizationId, {
          status: urlQuery.status,
          page: urlQuery.page,
          pageSize: urlQuery.pageSize,
        }),
      )
    : null;
  if (partners && !partners.ok) return { kind: "error", error: partners.error };

  const selected = organizations.ok
    ? organizations.data.find((org) => org.id === organizationId)
    : undefined;
  const orgReady = !selected?.status || selected.status === "ACTIVE";

  return {
    kind: "ok",
    data: {
      organizationId: organizationId ?? undefined,
      organizations,
      regions: regions.ok ? regions.data : [],
      partners: partners?.ok ? partners.data.data : [],
      canCreate:
        Boolean(organizationId) && orgReady && canCreateDistribution(actor),
      canUpdate: canUpdateDistribution(actor),
      serverPagination: partners?.ok
        ? toServerPagination(
            partners.data.pageInfo,
            urlQuery.pageSize,
            urlQuery.page,
          )
        : undefined,
      pageSize: urlQuery.pageSize,
      status: urlQuery.status,
    },
  };
}

export async function DistributionListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadDistributionListModel(actor, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const {
    organizationId,
    organizations,
    regions,
    partners,
    canCreate,
    canUpdate,
    serverPagination,
    pageSize,
    status,
  } = model.data;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "ops.distributionTitle")}
        description={t(locale, "ops.distributionBody")}
        actions={
          organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={organizations.data}
              value={organizationId ?? ""}
              alsoClear={["page", "status"]}
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <PageListShell>
        {!organizationId ? (
          <p className="ui-section-desc">{t(locale, "ops.selectOrg")}</p>
        ) : null}
        <DataGrid
          locale={locale}
          features={SERVER_LIST_GRID_FEATURES}
          serverPagination={serverPagination}
          initialPageSize={pageSize}
          exportFilename="egms-distribution-partners"
          viewHref={
            organizationId
              ? `/distribution/{id}?organizationId=${organizationId}`
              : undefined
          }
          toolbar={
            <ServerListToolbar
              locale={locale}
              facets={[
                {
                  value: status ?? "",
                  options: DISTRIBUTION_PARTNER_STATUSES.map((value) => ({
                    value,
                    label: statusLabel(locale, value),
                  })),
                  placeholder: t(locale, "grid.allValues"),
                  ariaLabel: t(locale, "common.status"),
                },
              ]}
            />
          }
          create={
            canCreate && organizationId
              ? {
                  label: t(locale, "ops.newPartner"),
                  title: t(locale, "ops.newPartner"),
                  description: t(locale, "ops.distributionBody"),
                  form: (
                    <CreateDistributionPartnerForm
                      locale={locale}
                      organizationId={organizationId}
                      regions={regions}
                    />
                  ),
                }
              : undefined
          }
          edit={
            canUpdate && organizationId
              ? {
                  title: t(locale, "grid.edit"),
                  description: t(locale, "ops.distributionBody"),
                  forms: Object.fromEntries(
                    partners.map((item) => [
                      item.id,
                      <EditDistributionPartnerForm
                        key={item.id}
                        locale={locale}
                        organizationId={organizationId}
                        partner={item}
                        regions={regions}
                      />,
                    ]),
                  ),
                }
              : undefined
          }
          rowIds={partners.map((item) => item.id)}
          mobilePrimaryColumnId="column-1"
          searchValues={partners.map((item) =>
            [item.code, item.nameEn, item.nameAm, item.type, item.status]
              .filter(Boolean)
              .join(" "),
          )}
          columns={[
            t(locale, "common.code"),
            t(locale, "common.name"),
            t(locale, "ops.partnerType"),
            t(locale, "common.status"),
          ]}
          empty={
            status ? t(locale, "grid.noResults") : t(locale, "ops.emptyPartners")
          }
          rows={partners.map((item) => [
            <span key={`${item.id}-c`} className="font-mono">
              {item.code}
            </span>,
            <BilingualName
              key={`${item.id}-n`}
              en={item.nameEn}
              am={item.nameAm}
              locale={locale}
            />,
            item.type ?? "—",
            <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
          ])}
        />
      </PageListShell>
    </>
  );
}
