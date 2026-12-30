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
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailOverviewCard,
  DetailSummaryStrip,
} from "@dechasaejara/react";
import { BilingualName, geoLabel } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate, localizedLabel } from "@/lib/format";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import { filterReferenceChildren } from "@/features/reference/reference-lookup";
import {
  referenceConfigForSlug,
  referenceDetailPath,
  type ReferenceSlug,
} from "@/features/reference/reference-resources";
import { t, type Locale } from "@/lib/i18n";
import { query, queryRecord, type FeatureResult, type QueryResult } from "@/lib/query";
import { normalizeStatus } from "@/features/workflows/workflow";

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
  const title = localizedLabel(locale, name.en, name.am, row.code);
  const parentId = referenceParentId(row, config.parentIdField);
  const parent =
    parentId && parents?.ok
      ? parents.data.find((entry) => entry.id === parentId)
      : undefined;
  const childRows =
    children?.ok && config.childSlug && config.childParentField
      ? filterReferenceChildren(children.data, config.childParentField, id)
      : [];
  const active = normalizeStatus(row.status) === "ACTIVE";

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref={`/reference/${slug}`}
        parentLabel={t(locale, config.labelKey)}
        currentLabel={title}
        entityCode={row.code}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="record"
        ariaLabel={t(locale, "common.entitySummary")}
        title={<BilingualName en={name.en} am={name.am} locale={locale} />}
        subtitle={t(locale, "reference.listDescription")}
        verified={active}
        verifiedLabel={t(locale, "common.verified")}
        status={row.status}
        meta={[
          {
            id: "code",
            label: t(locale, "common.code"),
            value: row.code,
            icon: "uid",
            mono: true,
          },
          ...(parent && config.parentSlug
            ? [
                {
                  id: "parent",
                  label: t(locale, "reference.parent"),
                  value: (
                    <Link
                      className="ui-link"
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
                  ),
                  icon: "org" as const,
                },
              ]
            : []),
          {
            id: "effective-from",
            label: t(locale, "reference.effectiveFrom"),
            value: formatDate(row.effectiveFrom, locale),
            icon: "calendar",
          },
          {
            id: "effective-to",
            label: t(locale, "reference.effectiveTo"),
            value: formatDate(row.effectiveTo, locale),
            icon: "calendar",
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "status",
            label: t(locale, "common.status"),
            value: row.status ?? "—",
            tone: "primary",
            icon: "overview",
            tabId: "reference-overview",
          },
          {
            id: "effective-from",
            label: t(locale, "reference.effectiveFrom"),
            value: formatDate(row.effectiveFrom, locale) ?? "—",
            tone: "blue",
            icon: "calendar",
            tabId: "reference-overview",
          },
        ]}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="reference-overview"
              title={t(locale, "reference.title")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewCard
                title={t(locale, config.labelKey)}
                description={t(locale, "reference.description")}
                icon="record"
              >
                <DetailFieldGrid>
                  <DetailField
                    icon="record"
                    label={t(locale, "common.name")}
                    value={<BilingualName en={name.en} am={name.am} locale={locale} />}
                  />
                  <DetailField
                    icon="uid"
                    label={t(locale, "common.code")}
                    value={row.code}
                    mono
                  />
                  {slug === "languages" ? (
                    <>
                      <DetailField
                        icon="record"
                        label={t(locale, "reference.nativeName")}
                        value={row.nativeName || row.nameAm}
                      />
                      <DetailField
                        icon="check"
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
                      <DetailField
                        icon="uid"
                        label={t(locale, "reference.symbol")}
                        value={row.symbol}
                        mono
                      />
                      <DetailField
                        icon="record"
                        label={t(locale, "reference.decimalScale")}
                        value={row.decimalScale?.toString()}
                      />
                    </>
                  ) : null}
                  {parent && config.parentSlug ? (
                    <DetailField
                      icon="org"
                      label={t(locale, "reference.parent")}
                      value={
                        <Link
                          className="ui-link"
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
                      icon="record"
                      label={t(locale, "common.description")}
                      value={localizedLabel(locale, row.descriptionEn, row.descriptionAm)}
                    />
                  ) : null}
                  <DetailField
                    icon="calendar"
                    label={t(locale, "reference.effectiveFrom")}
                    value={formatDate(row.effectiveFrom, locale)}
                  />
                  <DetailField
                    icon="calendar"
                    label={t(locale, "reference.effectiveTo")}
                    value={formatDate(row.effectiveTo, locale)}
                  />
                </DetailFieldGrid>
              </DetailOverviewCard>
            </DetailPanel>

            {childConfig && config.childSlug ? (
              <DetailPanel
                id="reference-children"
                title={t(locale, childConfig.labelKey)}
                tabLabel={t(locale, childConfig.labelKey)}
                tabIcon="record"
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