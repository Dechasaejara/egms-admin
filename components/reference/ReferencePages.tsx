import type { ReactNode } from "react";
import Link from "next/link";
import { listAdminReference } from "@/lib/api/admin";
import {
  getLanguages,
  getMarkingTypes,
  getRegions,
  getUnitsOfMeasure,
} from "@/lib/api/reference";
import type { AdminReferenceRow } from "@/lib/api/types";
import {
  CreateKebeleForm,
  CreateLanguageForm,
  CreateRegionForm,
  CreateUnitForm,
  CreateWoredaForm,
  CreateZoneForm,
} from "@/components/forms/reference/ReferenceCreateForms";
import {
  EditKebeleForm,
  EditLanguageForm,
  EditMarkingTypeForm,
  EditRegionForm,
  EditUnitForm,
  EditWoredaForm,
  EditZoneForm,
} from "@/components/forms/reference/EditReferenceForms";
import { ReferenceImportForm } from "@/components/forms/reference/ReferenceImportForm";
import { referenceParentId, referenceRowName } from "@/components/reference/reference-display";
import { BilingualName, geoLabel } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate, localizedLabel } from "@/lib/format";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import {
  filterReferenceChildren,
  findAdminReferenceRow,
} from "@/lib/reference-lookup";
import {
  referenceConfigForSlug,
  referenceDetailPath,
  type ReferenceSlug,
} from "@/lib/reference-resources";
import { t, type Locale } from "@/lib/i18n";
import { query, queryPublic, queryRecord, type QueryResult } from "@/lib/query";

function editFormForItem(locale: Locale, slug: ReferenceSlug, item: AdminReferenceRow) {
  switch (slug) {
    case "languages":
      return <EditLanguageForm locale={locale} item={item} modal />;
    case "regions":
      return <EditRegionForm locale={locale} item={item} modal />;
    case "zones":
      return <EditZoneForm locale={locale} item={item} modal />;
    case "woredas":
      return <EditWoredaForm locale={locale} item={item} modal />;
    case "kebeles":
      return <EditKebeleForm locale={locale} item={item} modal />;
    case "units":
      return <EditUnitForm locale={locale} item={item} modal />;
    case "marking-types":
      return <EditMarkingTypeForm locale={locale} item={item} modal />;
  }
}

function createChildForm(
  locale: Locale,
  childSlug: ReferenceSlug,
  parentId: string,
  parentOptions: QueryResult<AdminReferenceRow[]>,
) {
  switch (childSlug) {
    case "zones":
      return (
        <CreateZoneForm
          locale={locale}
          regions={parentOptions}
          modal
          defaultRegionId={parentId}
        />
      );
    case "woredas":
      return (
        <CreateWoredaForm
          locale={locale}
          zones={parentOptions}
          modal
          defaultZoneId={parentId}
        />
      );
    case "kebeles":
      return (
        <CreateKebeleForm
          locale={locale}
          woredas={parentOptions}
          modal
          defaultWoredaId={parentId}
        />
      );
    default:
      return null;
  }
}

function childEmptyKey(childSlug: ReferenceSlug) {
  switch (childSlug) {
    case "zones":
      return "reference.emptyZones" as const;
    case "woredas":
      return "reference.emptyWoredas" as const;
    case "kebeles":
      return "reference.emptyKebeles" as const;
    default:
      return "reference.empty" as const;
  }
}

function createFormForResource(
  locale: Locale,
  slug: ReferenceSlug,
  parents: QueryResult<AdminReferenceRow[]> | null,
) {
  const emptyParents = { ok: false as const, error: { message: "", code: "", status: 0 } };
  switch (slug) {
    case "languages":
      return <CreateLanguageForm locale={locale} modal />;
    case "regions":
      return <CreateRegionForm locale={locale} modal />;
    case "zones":
      return <CreateZoneForm locale={locale} regions={parents ?? emptyParents} modal />;
    case "woredas":
      return <CreateWoredaForm locale={locale} zones={parents ?? emptyParents} modal />;
    case "kebeles":
      return <CreateKebeleForm locale={locale} woredas={parents ?? emptyParents} modal />;
    case "units":
      return <CreateUnitForm locale={locale} modal />;
    default:
      return null;
  }
}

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
    columns.push(t(locale, "common.descriptionEn"));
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
    cells.push(<span key={`${item.id}-d`}>{item.descriptionEn || "—"}</span>);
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

export async function ReferenceListPage({
  locale,
  slug,
  admin,
}: {
  locale: Locale;
  slug: ReferenceSlug;
  admin: boolean;
}) {
  const config = referenceConfigForSlug(slug);
  if (config.adminOnly && !admin) {
    return <ForbiddenState locale={locale} />;
  }

  const [list, parents] = await Promise.all([
    admin
      ? query((token) => listAdminReference(token, config.apiResource))
      : loadPublicList(slug),
    admin && config.parentApiResource
      ? query((token) => listAdminReference(token, config.parentApiResource!))
      : Promise.resolve(null),
  ]);

  if (!list) {
    return <ForbiddenState locale={locale} />;
  }
  if (!list.ok) {
    return <PageFailure locale={locale} error={list.error} />;
  }

  const items = list.data as AdminReferenceRow[];
  const parentById = new Map(
    (parents?.ok ? parents.data : []).map((item) => [item.id, referenceRowName(item)]),
  );
  const canMutate = admin && (config.canCreate || config.canUpdate);
  const createForm = admin && config.canCreate ? createFormForResource(locale, slug, parents) : null;
  const importResource =
    slug === "regions"
      ? "region"
      : slug === "units"
        ? "unit-of-measure"
        : slug === "languages"
          ? "language"
          : null;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, config.labelKey)}
        description={t(locale, "reference.listDescription")}
      />
      <div className="detail-list-shell space-y-6">
        {admin && importResource ? (
          <DetailPanel title={t(locale, "admin.importTitle")}>
            <ReferenceImportForm locale={locale} defaultResource={importResource} />
          </DetailPanel>
        ) : null}
        <DataGrid
          locale={locale}
          features={{ filters: true, selection: Boolean(canMutate) }}
          exportFilename={`egms-reference-${slug}`}
          create={
            createForm
              ? {
                  label: t(locale, "reference.create"),
                  title: t(locale, "reference.create"),
                  description: t(locale, config.labelKey),
                  form: createForm,
                }
              : undefined
          }
          edit={
            admin && config.canUpdate
              ? {
                  title: t(locale, "reference.editTitle"),
                  description: t(locale, config.labelKey),
                  forms: Object.fromEntries(
                    items.map((item) => [item.id, editFormForItem(locale, slug, item)]),
                  ),
                }
              : undefined
          }
          rowIds={items.map((item) => item.id)}
          viewHref={admin ? `${referenceDetailPath(slug, "{id}")}` : undefined}
          searchValues={items.map(buildSearchValue)}
          columns={buildColumns(locale, slug, Boolean(config.parentIdField))}
          empty={t(locale, "reference.empty")}
          rows={items.map((item) =>
            buildRowCells(locale, slug, item, parentById, config.parentIdField),
          )}
        />

      </div>
    </>
  );
}

export async function ReferenceDetailPage({
  locale,
  slug,
  id,
  admin,
}: {
  locale: Locale;
  slug: ReferenceSlug;
  id: string;
  admin: boolean;
}) {
  const config = referenceConfigForSlug(slug);
  if (!admin) {
    return <ForbiddenState locale={locale} />;
  }

  const childConfig = config.childSlug ? referenceConfigForSlug(config.childSlug) : null;

  const [item, parents, children, childParentOptions] = await Promise.all([
    queryRecord((token) => findAdminReferenceRow(token, config.apiResource, id)),
    config.parentApiResource
      ? query((token) => listAdminReference(token, config.parentApiResource!))
      : Promise.resolve(null),
    childConfig
      ? query((token) => listAdminReference(token, childConfig.apiResource))
      : Promise.resolve(null),
    childConfig?.parentApiResource
      ? query((token) => listAdminReference(token, childConfig.parentApiResource!))
      : Promise.resolve(null),
  ]);

  if (!item.ok) {
    return <PageFailure locale={locale} error={item.error} />;
  }

  const row = item.data;
  const name = referenceRowName(row);
  const parentId = referenceParentId(row, config.parentIdField);
  const parent =
    parentId && parents?.ok
      ? parents.data.find((entry) => entry.id === parentId)
      : undefined;
  const childRows =
    children?.ok && config.childSlug && config.childParentField
      ? filterReferenceChildren(children.data, config.childParentField, id)
      : [];

  return (
    <>
      <PageHeader
        locale={locale}
        titleEn={name.en}
        titleAm={name.am}
        status={row.status}
        breadcrumbLabels={{
          [id]: localizedLabel(locale, name.en, name.am, row.code),
        }}
        meta={
          <>
            <span className="font-mono">{row.code}</span>
            {parent && config.parentSlug ? (
              <Link
                className="page-crumb-link"
                href={referenceDetailPath(config.parentSlug, parent.id)}
              >
                {geoLabel(
                  {
                    nameEn: parent.nameEn || parent.name || parent.code,
                    nameAm: parent.nameAm || parent.nativeName,
                  },
                  locale,
                )}
              </Link>
            ) : null}
          </>
        }
      />

      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <DetailFieldGrid>
                <DetailField
                  label={t(locale, "common.name")}
                  value={<BilingualName en={name.en} am={name.am} locale={locale} />}
                />
                <DetailField label={t(locale, "common.code")} value={row.code} mono />
                {slug === "languages" ? (
                  <>
                    <DetailField
                      label={t(locale, "reference.nativeName")}
                      value={row.nativeName || row.nameAm}
                    />
                    <DetailField
                      label={t(locale, "reference.isPublic")}
                      value={
                        row.isPublic
                          ? t(locale, "reference.publicYes")
                          : t(locale, "reference.publicNo")
                      }
                    />
                  </>
                ) : null}
                {slug === "units" ? (
                  <>
                    <DetailField label={t(locale, "reference.symbol")} value={row.symbol} mono />
                    <DetailField
                      label={t(locale, "reference.decimalScale")}
                      value={row.decimalScale?.toString()}
                    />
                  </>
                ) : null}
                {parent && config.parentSlug ? (
                  <DetailField
                    label={t(locale, "reference.parent")}
                    value={
                      <Link
                        className="page-crumb-link"
                        href={referenceDetailPath(config.parentSlug, parent.id)}
                      >
                        {geoLabel(
                          {
                            nameEn: parent.nameEn || parent.name || parent.code,
                            nameAm: parent.nameAm || parent.nativeName,
                          },
                          locale,
                        )}
                      </Link>
                    }
                  />
                ) : null}
                {slug === "marking-types" ? (
                  <>
                    <DetailField
                      label={t(locale, "common.descriptionEn")}
                      value={row.descriptionEn}
                    />
                    <DetailField
                      label={t(locale, "common.descriptionAm")}
                      value={row.descriptionAm}
                    />
                  </>
                ) : null}
                <DetailField
                  label={t(locale, "reference.effectiveFrom")}
                  value={formatDate(row.effectiveFrom, locale)}
                />
                <DetailField
                  label={t(locale, "reference.effectiveTo")}
                  value={formatDate(row.effectiveTo, locale)}
                />
              </DetailFieldGrid>
            </DetailPanel>

            {childConfig && config.childSlug ? (
              <DetailPanel
                title={t(locale, childConfig.labelKey)}
                description={t(locale, "reference.childGridHint")}
              >
                {children?.ok ? (
                  <DataGrid
                    locale={locale}
                    features={{ ...NESTED_GRID_FEATURES, edit: childConfig.canUpdate }}
                    initialPageSize={5}
                    exportFilename={`egms-reference-${config.childSlug}`}
                    viewHref={`${referenceDetailPath(config.childSlug, "{id}")}`}
                    edit={
                      childConfig.canUpdate
                        ? {
                            title: t(locale, "reference.editTitle"),
                            description: t(locale, childConfig.labelKey),
                            forms: Object.fromEntries(
                              childRows.map((child) => [
                                child.id,
                                editFormForItem(locale, config.childSlug!, child),
                              ]),
                            ),
                          }
                        : undefined
                    }
                    create={
                      childConfig.canCreate && childParentOptions
                        ? {
                            label: t(locale, "reference.create"),
                            title: t(locale, "reference.create"),
                            description: t(locale, childConfig.labelKey),
                            form: createChildForm(
                              locale,
                              config.childSlug,
                              id,
                              childParentOptions,
                            ),
                          }
                        : undefined
                    }
                    columns={[
                      t(locale, "common.name"),
                      t(locale, "common.code"),
                      t(locale, "common.status"),
                    ]}
                    rowIds={childRows.map((child) => child.id)}
                    rows={childRows.map((child) => {
                      const childName = referenceRowName(child);
                      return [
                        <BilingualName
                          key={`${child.id}-n`}
                          en={childName.en}
                          am={childName.am}
                          locale={locale}
                        />,
                        <span key={`${child.id}-c`} className="font-mono">
                          {child.code}
                        </span>,
                        <StatusBadge
                          key={`${child.id}-s`}
                          status={child.status}
                          locale={locale}
                        />,
                      ];
                    })}
                    searchValues={childRows.map(buildSearchValue)}
                    sortValues={childRows.map((child) => {
                      const childName = referenceRowName(child);
                      return {
                        name: childName.en,
                        code: child.code,
                        status: child.status,
                      };
                    })}
                    empty={t(locale, childEmptyKey(config.childSlug))}
                  />
                ) : children ? (
                  <SectionFailure locale={locale} error={children.error} />
                ) : null}
              </DetailPanel>
            ) : null}
          </>
        }
      />
    </>
  );
}
