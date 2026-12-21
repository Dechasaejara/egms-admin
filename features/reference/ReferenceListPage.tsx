import "server-only";

import type { ReactNode } from "react";
import {
  getLanguages,
  getMarkingTypes,
  getPorts,
  getRegions,
  getUnitsOfMeasure,
} from "@/lib/api/reference";
import type { AdminReferenceRow, AuthUser } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import {
  listAdminReferenceForFeature,
  listAdminReferencePageForFeature,
} from "@/features/reference/api";
import {
  createFormForResource,
  editFormForItem,
} from "@/features/reference/list-forms";
import {
  referenceParentId,
  referenceRowName,
} from "@/features/reference/reference-display";
import { parseListAdminReferenceQuery } from "@/features/reference/schemas";
import { ReferencePagedGrid } from "@/features/reference/components/ReferencePagedGrid";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { localizedLabel } from "@/lib/format";
import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { parseListPagination, toServerPagination } from "@/lib/list-pagination";
import {
  referenceConfigForSlug,
  referenceDetailPath,
  type ReferenceSlug,
} from "@/lib/reference-resources";
import { t, type Locale } from "@/lib/i18n";
import { query, queryPublic, type FeatureResult, type QueryResult } from "@/lib/query";

async function loadPublicList(slug: ReferenceSlug) {
  switch (slug) {
    case "languages":
      return queryPublic(() => getLanguages());
    case "regions":
      return queryPublic(() => getRegions());
    case "marking-types":
      return queryPublic(() => getMarkingTypes());
    case "units":
      return queryPublic(() => getUnitsOfMeasure());
    case "ports":
      return queryPublic(() => getPorts());
    default:
      return null;
  }
}

function parentName(
  item: AdminReferenceRow,
  parentById: Map<string, ReturnType<typeof referenceRowName>>,
  field?: "regionId" | "zoneId" | "woredaId",
) {
  const id = referenceParentId(item, field);
  if (!id) return undefined;
  return parentById.get(id);
}

function buildColumns(locale: Locale, slug: ReferenceSlug, hasParent: boolean): string[] {
  const columns = [t(locale, "common.name"), t(locale, "common.code")];
  if (slug === "languages") {
    columns.push(t(locale, "reference.nativeName"), t(locale, "reference.isPublic"));
  } else if (slug === "units") {
    columns.push(t(locale, "reference.symbol"));
  }
  if (hasParent) {
    columns.push(t(locale, "reference.parent"));
  }
  if (slug === "marking-types") {
    columns.push(t(locale, "common.description"));
  }
  columns.push(t(locale, "common.status"));
  return columns;
}

function buildRowCells(
  locale: Locale,
  slug: ReferenceSlug,
  item: AdminReferenceRow,
  parentById: Map<string, ReturnType<typeof referenceRowName>>,
  field?: "regionId" | "zoneId" | "woredaId",
): ReactNode[] {
  const name = referenceRowName(item);
  const cells: ReactNode[] = [
    <BilingualName key={`${item.id}-n`} en={name.en} am={name.am} locale={locale} />,
    <span key={`${item.id}-c`} className="font-mono">
      {item.code}
    </span>,
  ];

  if (slug === "languages") {
    cells.push(
      <span key={`${item.id}-native`}>{item.nativeName || item.nameAm || "—"}</span>,
      <span key={`${item.id}-public`}>
        {item.isPublic ? t(locale, "reference.publicYes") : t(locale, "reference.publicNo")}
      </span>,
    );
  } else if (slug === "units") {
    cells.push(
      <span key={`${item.id}-sym`} className="font-mono">
        {item.symbol || "—"}
      </span>,
    );
  }

  if (field) {
    const parent = parentName(item, parentById, field);
    cells.push(
      parent ? (
        <BilingualName
          key={`${item.id}-p`}
          en={parent.en}
          am={parent.am}
          locale={locale}
        />
      ) : (
        "—"
      ),
    );
  }

  if (slug === "marking-types") {
    cells.push(
      <span key={`${item.id}-d`}>
        {localizedLabel(locale, item.descriptionEn, item.descriptionAm)}
      </span>,
    );
  }

  cells.push(<StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />);
  return cells;
}

function buildSearchValue(item: AdminReferenceRow) {
  return [
    item.nameEn,
    item.nameAm,
    item.name,
    item.nativeName,
    item.code,
    item.status,
    item.symbol,
    item.descriptionEn,
    item.descriptionAm,
  ]
    .filter(Boolean)
    .join(" ");
}

type ReferenceListModel = {
  items: AdminReferenceRow[];
  parents: QueryResult<AdminReferenceRow[]> | null;
  paged: boolean;
  page: number;
  pageSize: number;
  totalItems: number;
  admin: boolean;
};

async function loadReferenceListModel(
  actor: AuthUser,
  slug: ReferenceSlug,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<ReferenceListModel>> {
  const config = referenceConfigForSlug(slug);
  const admin = hasAdminSystem(actor);
  if (config.adminOnly && !admin) return { kind: "forbidden" };

  if (admin) {
    const pagination = parseListPagination(params);
    const queryInput = parseListAdminReferenceQuery({
      page: pagination.page,
      pageSize: pagination.pageSize,
    });
    const [list, parents] = await Promise.all([
      query((token) =>
        listAdminReferencePageForFeature(token, config.apiResource, {
          page: queryInput.page,
          pageSize: queryInput.pageSize,
        }),
      ),
      config.parentApiResource
        ? query((token) =>
            listAdminReferenceForFeature(token, config.parentApiResource!),
          )
        : Promise.resolve(null),
    ]);
    if (!list.ok) return { kind: "error", error: list.error };
    const serverPagination = toServerPagination(
      list.data.pageInfo,
      queryInput.pageSize,
      queryInput.page,
    );
    return {
      kind: "ok",
      data: {
        items: list.data.data,
        parents,
        paged: true,
        page: serverPagination.page,
        pageSize: serverPagination.pageSize,
        totalItems: serverPagination.totalItems,
        admin,
      },
    };
  }

  const list = await loadPublicList(slug);
  if (!list) return { kind: "forbidden" };
  if (!list.ok) return { kind: "error", error: list.error };
  return {
    kind: "ok",
    data: {
      items: list.data as AdminReferenceRow[],
      parents: null,
      paged: false,
      page: 1,
      pageSize: list.data.length,
      totalItems: list.data.length,
      admin,
    },
  };
}

export async function ReferenceListPage({
  locale,
  actor,
  slug,
  params = {},
}: {
  locale: Locale;
  actor: AuthUser;
  slug: ReferenceSlug;
  params?: Record<string, string | string[] | undefined>;
}) {
  const model = await loadReferenceListModel(actor, slug, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const config = referenceConfigForSlug(slug);
  const { items, parents, paged, page, pageSize, totalItems, admin } = model.data;
  const parentById = new Map(
    (parents?.ok ? parents.data : []).map((item) => [item.id, referenceRowName(item)]),
  );
  const createForm =
    admin && config.canCreate ? createFormForResource(locale, slug, parents) : null;
  const columns = buildColumns(locale, slug, Boolean(config.parentIdField));
  const rows = items.map((item) =>
    buildRowCells(locale, slug, item, parentById, config.parentIdField),
  );
  const edit =
    admin && config.canUpdate
      ? {
          title: t(locale, "reference.editTitle"),
          description: t(locale, config.labelKey),
          forms: Object.fromEntries(
            items.map((item) => [item.id, editFormForItem(locale, slug, item)]),
          ),
        }
      : undefined;
  const create = createForm
    ? {
        label: t(locale, "reference.create"),
        title: t(locale, "reference.create"),
        description: t(locale, config.labelKey),
        form: createForm,
      }
    : undefined;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, config.labelKey)}
        description={t(locale, "reference.listDescription")}
        meta={
          paged ? (
            <span>{t(locale, "grid.recordCount", { count: totalItems })}</span>
          ) : undefined
        }
      />
      <PageListShell className="space-y-6">
        {paged ? (
          <ReferencePagedGrid
            locale={locale}
            exportFilename={`egms-reference-${slug}`}
            create={create}
            edit={edit}
            rowIds={items.map((item) => item.id)}
            viewHref={admin ? `${referenceDetailPath(slug, "{id}")}` : undefined}
            columns={columns}
            empty={t(locale, "reference.empty")}
            rows={rows}
            page={page}
            pageSize={pageSize}
            totalItems={totalItems}
          />
        ) : (
          <DataGrid
            locale={locale}
            features={LIST_GRID_FEATURES}
            exportFilename={`egms-reference-${slug}`}
            create={create}
            edit={edit}
            rowIds={items.map((item) => item.id)}
            searchValues={items.map(buildSearchValue)}
            columns={columns}
            empty={t(locale, "reference.empty")}
            rows={rows}
          />
        )}
      </PageListShell>
    </>
  );
}
