import type { ReactNode } from "react";
import { importReferenceAction, setRegionStatusAction } from "@/lib/actions/admin";
import { listAdminReference } from "@/lib/api/admin";
import {
  getGoodsCategories,
  getLanguages,
  getMarkingTypes,
  getRegions,
  getUnitsOfMeasure,
} from "@/lib/api/reference";
import type { AdminReferenceRow, GeoNode, ReferenceItem, UnitOfMeasure } from "@/lib/api/types";
import {
  CreateCategoryForm,
  CreateKebeleForm,
  CreateLanguageForm,
  CreateRegionForm,
  CreateUnitForm,
  CreateWoredaForm,
  CreateZoneForm,
} from "@/components/forms/reference/ReferenceCreateForms";
import { Accordion } from "@/components/ui/Accordion";
import { BilingualName, Field, geoLabel } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { DataGrid } from "@/components/ui/DataGrid";
import type { DataGridCreate } from "@/components/ui/data-grid/types";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t, type Locale } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query, type QueryResult } from "@/lib/query";

type ReferenceRow = ReferenceItem | GeoNode | UnitOfMeasure | AdminReferenceRow;

const IMPORT_RESOURCES = [
  { value: "region", labelKey: "reference.regions" },
  { value: "goods-category", labelKey: "reference.categories" },
  { value: "unit-of-measure", labelKey: "reference.units" },
  { value: "language", labelKey: "reference.languages" },
] as const;

function rowName(item: ReferenceRow) {
  return {
    en: item.nameEn || ("name" in item ? item.name : undefined) || item.code,
    am: item.nameAm || ("nativeName" in item ? item.nativeName : undefined),
  };
}

function ReferenceBody({
  locale,
  title,
  slug,
  result,
  create,
}: {
  locale: Locale;
  title: string;
  slug: string;
  result: QueryResult<ReferenceRow[]>;
  create?: DataGridCreate;
}) {
  if (!result.ok) {
    return <SectionFailure locale={locale} error={result.error} />;
  }

  return (
    <DataGrid
      locale={locale}
      features={{ filters: true }}
      caption={title}
      exportFilename={`egms-reference-${slug}`}
      create={create}
      rowIds={result.data.map((item) => item.id)}
      searchValues={result.data.map((item) =>
        [item.nameEn, item.nameAm, item.code, item.status, "name" in item ? item.name : ""]
          .filter(Boolean)
          .join(" "),
      )}
      columns={[
        t(locale, "common.name"),
        t(locale, "common.code"),
        t(locale, "common.status"),
      ]}
      empty={t(locale, "reference.empty")}
      rows={result.data.map((item) => {
        const name = rowName(item);
        return [
          <BilingualName key={`${item.id}-n`} en={name.en} am={name.am} locale={locale} />,
          <span key={`${item.id}-c`} className="font-mono">
            {item.code}
            {"symbol" in item && item.symbol ? ` (${item.symbol})` : ""}
          </span>,
          <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
        ];
      })}
    />
  );
}

function RegionStatusForm({
  locale,
  regions,
}: {
  locale: Locale;
  regions: QueryResult<AdminReferenceRow[]>;
}) {
  return (
    <MutationForm
      action={setRegionStatusAction.bind(null, "")}
      locale={locale}
      className="card grid gap-4 p-4 sm:grid-cols-2"
    >
      <DropdownField
        label={t(locale, "reference.regions")}
        locale={locale}
        name="id"
        required
        placeholder={t(locale, "common.select")}
        options={
          regions.ok
            ? regions.data.map((item) => ({
                value: item.id,
                label: geoLabel(
                  { nameEn: item.nameEn || item.code, nameAm: item.nameAm },
                  locale,
                ),
              }))
            : []
        }
      />
      <DropdownField
        label={t(locale, "common.status")}
        locale={locale}
        name="status"
        searchable={false}
        clearable={false}
        defaultValue="INACTIVE"
        options={[
          { value: "ACTIVE", label: "ACTIVE" },
          { value: "INACTIVE", label: "INACTIVE" },
        ]}
      />
      <SubmitButton locale={locale}>{t(locale, "reference.setStatus")}</SubmitButton>
    </MutationForm>
  );
}

async function PublicReference({ locale }: { locale: Locale }) {
  const [languages, regions, categories, markingTypes, units] = await Promise.all([
    query((token) => getLanguages(token)),
    query((token) => getRegions(token)),
    query((token) => getGoodsCategories(token)),
    query((token) => getMarkingTypes(token)),
    query((token) => getUnitsOfMeasure(token)),
  ]);

  if (!languages.ok && !regions.ok && !categories.ok && !markingTypes.ok && !units.ok) {
    return <PageFailure locale={locale} error={languages.error} />;
  }

  const sections = [
    { slug: "languages", title: t(locale, "reference.languages"), result: languages },
    { slug: "regions", title: t(locale, "reference.regions"), result: regions },
    { slug: "categories", title: t(locale, "reference.categories"), result: categories },
    { slug: "marking-types", title: t(locale, "reference.markingTypes"), result: markingTypes },
    { slug: "units", title: t(locale, "reference.units"), result: units },
  ];

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "reference.title")}
        description={t(locale, "reference.description")}
      />
      <Accordion
        locale={locale}
        type="single"
        defaultValue="languages"
        items={sections.map((section) => ({
          id: section.slug,
          title: section.title,
          meta: section.result.ok ? `(${section.result.data.length})` : undefined,
          children: (
            <ReferenceBody
              locale={locale}
              title={section.title}
              slug={section.slug}
              result={section.result}
            />
          ),
        }))}
      />
    </>
  );
}

async function AdminReference({ locale }: { locale: Locale }) {
  const [languages, regions, zones, woredas, kebeles, categories, markingTypes, units] =
    await Promise.all([
      query((token) => listAdminReference(token, "languages")),
      query((token) => listAdminReference(token, "regions")),
      query((token) => listAdminReference(token, "zones")),
      query((token) => listAdminReference(token, "woredas")),
      query((token) => listAdminReference(token, "kebeles")),
      query((token) => listAdminReference(token, "goods-categories")),
      query((token) => listAdminReference(token, "marking-types")),
      query((token) => listAdminReference(token, "units-of-measure")),
    ]);

  if (
    !languages.ok &&
    !regions.ok &&
    !zones.ok &&
    !woredas.ok &&
    !kebeles.ok &&
    !categories.ok &&
    !markingTypes.ok &&
    !units.ok
  ) {
    return <PageFailure locale={locale} error={languages.error} />;
  }

  const createMeta = (title: string, form: ReactNode): DataGridCreate => ({
    label: t(locale, "reference.create"),
    title: t(locale, "reference.create"),
    description: title,
    form,
  });

  const sections: Array<{
    slug: string;
    title: string;
    result: QueryResult<AdminReferenceRow[]>;
    create?: DataGridCreate;
    extra?: ReactNode;
  }> = [
    {
      slug: "languages",
      title: t(locale, "reference.languages"),
      result: languages,
      create: createMeta(t(locale, "reference.languages"), <CreateLanguageForm locale={locale} />),
    },
    {
      slug: "regions",
      title: t(locale, "reference.regions"),
      result: regions,
      create: createMeta(t(locale, "reference.regions"), <CreateRegionForm locale={locale} />),
      extra: <RegionStatusForm locale={locale} regions={regions} />,
    },
    {
      slug: "zones",
      title: t(locale, "reference.zones"),
      result: zones,
      create: createMeta(
        t(locale, "reference.zones"),
        <CreateZoneForm locale={locale} regions={regions} />,
      ),
    },
    {
      slug: "woredas",
      title: t(locale, "reference.woredas"),
      result: woredas,
      create: createMeta(
        t(locale, "reference.woredas"),
        <CreateWoredaForm locale={locale} zones={zones} />,
      ),
    },
    {
      slug: "kebeles",
      title: t(locale, "reference.kebeles"),
      result: kebeles,
      create: createMeta(
        t(locale, "reference.kebeles"),
        <CreateKebeleForm locale={locale} woredas={woredas} />,
      ),
    },
    {
      slug: "categories",
      title: t(locale, "reference.categories"),
      result: categories,
      create: createMeta(
        t(locale, "reference.categories"),
        <CreateCategoryForm locale={locale} categories={categories} />,
      ),
    },
    {
      slug: "marking-types",
      title: t(locale, "reference.markingTypes"),
      result: markingTypes,
    },
    {
      slug: "units",
      title: t(locale, "reference.units"),
      result: units,
      create: createMeta(t(locale, "reference.units"), <CreateUnitForm locale={locale} />),
    },
  ];

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "reference.title")}
        description={t(locale, "reference.description")}
      />

      <Accordion
        locale={locale}
        type="single"
        defaultValue="languages"
        items={sections.map((section) => ({
          id: section.slug,
          title: section.title,
          meta: section.result.ok ? `(${section.result.data.length})` : undefined,
          children: (
            <div className="space-y-6">
              <ReferenceBody
                locale={locale}
                title={section.title}
                slug={section.slug}
                result={section.result}
                create={section.create}
              />
              {section.extra}
            </div>
          ),
        }))}
      />
    </>
  );
}

export default async function ReferencePage() {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (hasAdminSystem(user)) {
    return <AdminReference locale={locale} />;
  }
  return <PublicReference locale={locale} />;
}
