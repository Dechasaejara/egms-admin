import "server-only";

import Link from "next/link";
import type { AdminReferenceRow, AuthUser } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import {
  findAdminReferenceRowForFeature,
  listAdminReferenceForFeature,
} from "@/features/reference/api";
import {
  childEmptyKey,
  createChildForm,
  editFormForItem,
} from "@/features/reference/list-forms";
import {
  referenceParentId,
  referenceRowName,
} from "@/features/reference/reference-display";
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
import { filterReferenceChildren } from "@/lib/reference-lookup";
import {
  referenceConfigForSlug,
  referenceDetailPath,
  type ReferenceSlug,
} from "@/lib/reference-resources";
import { t, type Locale } from "@/lib/i18n";
import { query, queryRecord, type FeatureResult, type QueryResult } from "@/lib/query";

type ReferenceDetailModel = {
  row: AdminReferenceRow;
  parents: QueryResult<AdminReferenceRow[]> | null;
  children: QueryResult<AdminReferenceRow[]> | null;
  childParentOptions: QueryResult<AdminReferenceRow[]> | null;
};

async function loadReferenceDetailModel(
  actor: AuthUser,
  slug: ReferenceSlug,
  id: string,
): Promise<FeatureResult<ReferenceDetailModel>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" };

  const config = referenceConfigForSlug(slug);
  const childConfig = config.childSlug ? referenceConfigForSlug(config.childSlug) : null;

  const [item, parents, children, childParentOptions] = await Promise.all([
    queryRecord((token) =>
      findAdminReferenceRowForFeature(token, config.apiResource, id),
    ),
    config.parentApiResource
      ? query((token) =>
          listAdminReferenceForFeature(token, config.parentApiResource!),
        )
      : Promise.resolve(null),
    childConfig
      ? query((token) =>
          listAdminReferenceForFeature(token, childConfig.apiResource),
        )
      : Promise.resolve(null),
    childConfig?.parentApiResource
      ? query((token) =>
          listAdminReferenceForFeature(token, childConfig.parentApiResource!),
        )
      : Promise.resolve(null),
  ]);

  if (!item.ok) return { kind: "error", error: item.error };

  return {
    kind: "ok",
    data: {
      row: item.data,
      parents,
      children,
      childParentOptions,
    },
  };
}

function buildSearchValue(item: AdminReferenceRow) {
  return [item.nameEn, item.nameAm, item.name, item.code, item.status]
    .filter(Boolean)
    .join(" ");
}

export async function ReferenceDetailPage({
  locale,
  actor,
  slug,
  id,
}: {
  locale: Locale;
  actor: AuthUser;
  slug: ReferenceSlug;
  id: string;
}) {
  const model = await loadReferenceDetailModel(actor, slug, id);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const config = referenceConfigForSlug(slug);
  const childConfig = config.childSlug ? referenceConfigForSlug(config.childSlug) : null;
  const { row, parents, children, childParentOptions } = model.data;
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
                  <DetailField
                    label={t(locale, "common.description")}
                    value={localizedLabel(locale, row.descriptionEn, row.descriptionAm)}
                  />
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
