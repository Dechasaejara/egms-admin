import "server-only";

import { Suspense } from "react";
import type { AuthUser, Organization } from "@/lib/api/types";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { canCreateLicense, canReadLicense } from "@/lib/auth/permissions";
import {
  countIssuedLicensesForFeature,
  countLicenseApplicationsForFeature,
  listIssuedLicensesForFeature,
  listLicenseApplicationsForFeature,
} from "@/features/licenses/api";
import { LicensesListTabNav } from "@/features/licenses/components/LicensesListTabNav";
import {
  LicensesListGrid,
  type LicensesListGridModel,
} from "@/features/licenses/LicensesListGrid";
import {
  parseLicensesListUrlQuery,
  type LicensesListUrlQuery,
} from "@/features/licenses/licenses-list-query";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListPagePanel, PageListShell } from "@/components/ui/PageListShell";
import { PageListTabPanel } from "@/components/ui/TabRail";
import {
  ForbiddenState,
  PageFailure,
  SectionFailure,
} from "@/components/ui/QueryState";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import {
  organizationScopeParam,
  resolveOrganizationScope,
} from "@/lib/organization-scope.server";
import { query, type FeatureResult, type QueryResult } from "@/lib/query";

type LicensesListPageModel = LicensesListGridModel & {
  applicationCount: number;
  issuedCount: number;
  organizationParam: string;
  organizations: QueryResult<Organization[]>;
};

async function loadLicensesListModel(
  actor: AuthUser,
  urlQuery: LicensesListUrlQuery,
): Promise<FeatureResult<LicensesListPageModel>> {
  if (!canReadLicense(actor)) return { kind: "forbidden" };

  const organizationId = await resolveOrganizationScope(urlQuery.organizationId);
  const organizationParam = await organizationScopeParam(urlQuery.organizationId);
  const orgFilters = organizationId ? { organizationId } : {};
  const statusFilters = urlQuery.status
    ? { ...orgFilters, status: urlQuery.status }
    : orgFilters;

  const applicationsPromise =
    urlQuery.view === "applications"
      ? query((token) =>
          listLicenseApplicationsForFeature(token, {
            ...statusFilters,
            page: urlQuery.page,
            pageSize: urlQuery.pageSize,
          }),
        )
      : null;
  const licensesPromise =
    urlQuery.view === "issued"
      ? query((token) =>
          listIssuedLicensesForFeature(token, {
            ...statusFilters,
            page: urlQuery.page,
            pageSize: urlQuery.pageSize,
          }),
        )
      : null;

  const [organizations, applicationCount, issuedCount, applicationsPage, licensesPage] =
    await Promise.all([
      query((token) => listOrganizationsForScopePicker(token)),
      query((token) => countLicenseApplicationsForFeature(token, orgFilters)),
      query((token) => countIssuedLicensesForFeature(token, orgFilters)),
      applicationsPromise,
      licensesPromise,
    ]);

  if (!applicationCount.ok) return { kind: "error", error: applicationCount.error };
  if (!issuedCount.ok) return { kind: "error", error: issuedCount.error };

  if (urlQuery.view === "applications") {
    if (!applicationsPage?.ok) {
      return {
        kind: "error",
        error: applicationsPage?.error ?? {
          message: "License application list failed",
          code: "REQUEST_FAILED",
          status: 500,
        },
      };
    }
    const serverPagination = toServerPagination(
      applicationsPage.data.pageInfo,
      urlQuery.pageSize,
      urlQuery.page,
    );
    return {
      kind: "ok",
      data: {
        view: urlQuery.view,
        applications: applicationsPage.data.data,
        licenses: [],
        organizations,
        totalItems: serverPagination.totalItems,
        allowCreate: canCreateLicense(actor),
        applicationCount: applicationCount.data,
        issuedCount: issuedCount.data,
        organizationParam,
        listQuery: {
          ...urlQuery,
          organizationId,
          page: serverPagination.page,
          pageSize: serverPagination.pageSize,
        },
      },
    };
  }

  if (!licensesPage?.ok) {
    return {
      kind: "error",
      error: licensesPage?.error ?? {
        message: "Issued license list failed",
        code: "REQUEST_FAILED",
        status: 500,
      },
    };
  }

  const serverPagination = toServerPagination(
    licensesPage.data.pageInfo,
    urlQuery.pageSize,
    urlQuery.page,
  );
  return {
    kind: "ok",
    data: {
      view: urlQuery.view,
      applications: [],
      licenses: licensesPage.data.data,
      organizations,
      totalItems: serverPagination.totalItems,
      allowCreate: canCreateLicense(actor),
      applicationCount: applicationCount.data,
      issuedCount: issuedCount.data,
      organizationParam,
      listQuery: {
        ...urlQuery,
        organizationId,
        page: serverPagination.page,
        pageSize: serverPagination.pageSize,
      },
    },
  };
}

export async function LicensesListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const urlQuery = parseLicensesListUrlQuery(params);
  const model = await loadLicensesListModel(actor, urlQuery);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { view, applicationCount, issuedCount } = model.data;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "licenses.title")}
        description={t(locale, "licenses.platformDescription")}
        meta={
          <span>
            {t(locale, "licenses.applications")}: {applicationCount} ·{" "}
            {t(locale, "licenses.issued")}: {issuedCount}
          </span>
        }
        actions={
          model.data.organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={model.data.organizations.data}
              value={model.data.organizationParam}
              includeAll
              alsoClear={["status", "page"]}
            />
          ) : (
            <SectionFailure locale={locale} error={model.data.organizations.error} />
          )
        }
      />
      <PageListShell>
        <ListPagePanel
          toolbar={
            <LicensesListTabNav
              locale={locale}
              view={view}
              organizationId={model.data.listQuery.organizationId}
              applicationCount={applicationCount}
              issuedCount={issuedCount}
            />
          }
        >
          <PageListTabPanel
            panelId={
              view === "applications"
                ? "licenses-panel-applications"
                : "licenses-panel-issued"
            }
            tabId={view}
          >
            <Suspense fallback={<RouteSkeleton />}>
              <LicensesListGrid locale={locale} model={model.data} />
            </Suspense>
          </PageListTabPanel>
        </ListPagePanel>
      </PageListShell>
    </>
  );
}
