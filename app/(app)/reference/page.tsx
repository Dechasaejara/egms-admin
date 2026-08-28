import type { ReactNode } from "react";
import {
  createReferenceAction,
  importReferenceAction,
  setRegionStatusAction,
} from "@/lib/actions/admin";
import { listAdminReference } from "@/lib/api/admin";
import {
  getGoodsCategories,
  getLanguages,
  getMarkingTypes,
  getRegions,
  getUnitsOfMeasure,
} from "@/lib/api/reference";
import type { AdminReferenceRow, GeoNode, ReferenceItem, UnitOfMeasure } from "@/lib/api/types";
import { Accordion } from "@/components/ui/Accordion";
import { BilingualField, BilingualName, Field, geoLabel } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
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
}: {
  locale: Locale;
  title: string;
  slug: string;
  result: QueryResult<ReferenceRow[]>;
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

function EffectiveFields({ locale }: { locale: Locale }) {
  return (
    <>
      <Field label={t(locale, "common.status")}>
        <select className="field" name="status" defaultValue="ACTIVE">
          <option value="ACTIVE">ACTIVE</option>
          <option value="INACTIVE">INACTIVE</option>
        </select>
      </Field>
      <Field label={t(locale, "reference.effectiveFrom")}>
        <input className="field" type="datetime-local" name="effectiveFrom" />
      </Field>
      <Field label={t(locale, "reference.effectiveTo")}>
        <input className="field" type="datetime-local" name="effectiveTo" />
      </Field>
    </>
  );
}

function ParentSelect({
  locale,
  name,
  options,
}: {
  locale: Locale;
  name: string;
  options: QueryResult<AdminReferenceRow[]>;
}) {
  return (
    <Field label={t(locale, "reference.parent")}>
      <select className="field" name={name} required>
        <option value="">{t(locale, "common.select")}</option>
        {options.ok
          ? options.data.map((item) => (
              <option key={item.id} value={item.id}>
                {geoLabel(
                  { nameEn: item.nameEn || item.name || item.code, nameAm: item.nameAm || item.nativeName },
                  locale,
                )}
              </option>
            ))
          : null}
      </select>
    </Field>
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
    <div className="space-y-8">
      <PageHeader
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
    </div>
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

  const sections: Array<{
    slug: string;
    title: string;
    result: QueryResult<AdminReferenceRow[]>;
    form?: ReactNode;
  }> = [
    {
      slug: "languages",
      title: t(locale, "reference.languages"),
      result: languages,
      form: (
        <MutationForm
          action={createReferenceAction.bind(null, "languages")}
          locale={locale}
          className="grid gap-4 sm:grid-cols-2"
        >
          <Field label={t(locale, "common.code")}>
            <input className="field font-mono" name="code" required />
          </Field>
          <Field label={t(locale, "common.name")}>
            <input className="field" name="name" required />
          </Field>
          <Field label={t(locale, "reference.nativeName")}>
            <input className="field" name="nativeName" />
          </Field>
          <label className="flex min-h-[var(--touch)] items-center gap-3">
            <input type="checkbox" name="isPublic" defaultChecked />
            <span>{t(locale, "reference.isPublic")}</span>
          </label>
          <EffectiveFields locale={locale} />
          <SubmitButton locale={locale}>{t(locale, "reference.create")}</SubmitButton>
        </MutationForm>
      ),
    },
    {
      slug: "regions",
      title: t(locale, "reference.regions"),
      result: regions,
      form: (
        <div className="space-y-6">
          <MutationForm
            action={createReferenceAction.bind(null, "regions")}
            locale={locale}
            className="grid gap-4 sm:grid-cols-2"
          >
            <Field label={t(locale, "common.code")}>
              <input className="field font-mono" name="code" required />
            </Field>
            <div className="sm:col-span-2">
              <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
            </div>
            <EffectiveFields locale={locale} />
            <SubmitButton locale={locale}>{t(locale, "reference.create")}</SubmitButton>
          </MutationForm>
          <MutationForm
            action={setRegionStatusAction.bind(null, "")}
            locale={locale}
            className="grid gap-4 sm:grid-cols-2"
          >
            <Field label={t(locale, "reference.regions")}>
              <select className="field" name="id" required>
                <option value="">{t(locale, "common.select")}</option>
                {regions.ok
                  ? regions.data.map((item) => (
                      <option key={item.id} value={item.id}>
                        {geoLabel(
                          { nameEn: item.nameEn || item.code, nameAm: item.nameAm },
                          locale,
                        )}
                      </option>
                    ))
                  : null}
              </select>
            </Field>
            <Field label={t(locale, "common.status")}>
              <select className="field" name="status" defaultValue="INACTIVE">
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </Field>
            <SubmitButton locale={locale}>{t(locale, "reference.setStatus")}</SubmitButton>
          </MutationForm>
        </div>
      ),
    },
    {
      slug: "zones",
      title: t(locale, "reference.zones"),
      result: zones,
      form: (
        <MutationForm
          action={createReferenceAction.bind(null, "zones")}
          locale={locale}
          className="grid gap-4 sm:grid-cols-2"
        >
          <Field label={t(locale, "common.code")}>
            <input className="field font-mono" name="code" required />
          </Field>
          <ParentSelect locale={locale} name="regionId" options={regions} />
          <div className="sm:col-span-2">
            <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
          </div>
          <EffectiveFields locale={locale} />
          <SubmitButton locale={locale}>{t(locale, "reference.create")}</SubmitButton>
        </MutationForm>
      ),
    },
    {
      slug: "woredas",
      title: t(locale, "reference.woredas"),
      result: woredas,
      form: (
        <MutationForm
          action={createReferenceAction.bind(null, "woredas")}
          locale={locale}
          className="grid gap-4 sm:grid-cols-2"
        >
          <Field label={t(locale, "common.code")}>
            <input className="field font-mono" name="code" required />
          </Field>
          <ParentSelect locale={locale} name="zoneId" options={zones} />
          <div className="sm:col-span-2">
            <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
          </div>
          <EffectiveFields locale={locale} />
          <SubmitButton locale={locale}>{t(locale, "reference.create")}</SubmitButton>
        </MutationForm>
      ),
    },
    {
      slug: "kebeles",
      title: t(locale, "reference.kebeles"),
      result: kebeles,
      form: (
        <MutationForm
          action={createReferenceAction.bind(null, "kebeles")}
          locale={locale}
          className="grid gap-4 sm:grid-cols-2"
        >
          <Field label={t(locale, "common.code")}>
            <input className="field font-mono" name="code" required />
          </Field>
          <ParentSelect locale={locale} name="woredaId" options={woredas} />
          <div className="sm:col-span-2">
            <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
          </div>
          <EffectiveFields locale={locale} />
          <SubmitButton locale={locale}>{t(locale, "reference.create")}</SubmitButton>
        </MutationForm>
      ),
    },
    {
      slug: "categories",
      title: t(locale, "reference.categories"),
      result: categories,
      form: (
        <MutationForm
          action={createReferenceAction.bind(null, "goods-categories")}
          locale={locale}
          className="grid gap-4 sm:grid-cols-2"
        >
          <Field label={t(locale, "common.code")}>
            <input className="field font-mono" name="code" required />
          </Field>
          <Field label={t(locale, "reference.parent")}>
            <select className="field" name="parentId">
              <option value="">{t(locale, "common.optional")}</option>
              {categories.ok
                ? categories.data.map((item) => (
                    <option key={item.id} value={item.id}>
                      {geoLabel(
                        { nameEn: item.nameEn || item.code, nameAm: item.nameAm },
                        locale,
                      )}
                    </option>
                  ))
                : null}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
          </div>
          <Field label={t(locale, "common.descriptionEn")}>
            <input className="field" name="descriptionEn" />
          </Field>
          <Field label={t(locale, "common.descriptionAm")}>
            <input className="field" name="descriptionAm" />
          </Field>
          <label className="flex min-h-[var(--touch)] items-center gap-3">
            <input type="checkbox" name="isExciseable" />
            <span>{t(locale, "reference.exciseable")}</span>
          </label>
          <EffectiveFields locale={locale} />
          <SubmitButton locale={locale}>{t(locale, "reference.create")}</SubmitButton>
        </MutationForm>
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
      form: (
        <MutationForm
          action={createReferenceAction.bind(null, "units-of-measure")}
          locale={locale}
          className="grid gap-4 sm:grid-cols-2"
        >
          <Field label={t(locale, "common.code")}>
            <input className="field font-mono" name="code" required />
          </Field>
          <Field label={t(locale, "reference.symbol")}>
            <input className="field" name="symbol" />
          </Field>
          <div className="sm:col-span-2">
            <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
          </div>
          <Field label={t(locale, "reference.decimalScale")}>
            <input className="field" name="decimalScale" type="number" min={0} />
          </Field>
          <EffectiveFields locale={locale} />
          <SubmitButton locale={locale}>{t(locale, "reference.create")}</SubmitButton>
        </MutationForm>
      ),
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title={t(locale, "reference.title")}
        description={t(locale, "reference.description")}
      />
      <MutationForm action={importReferenceAction} locale={locale} className="card space-y-4 p-5">
        <h2 className="font-semibold">{t(locale, "reference.import")}</h2>
        <Field label={t(locale, "common.resourceType")}>
          <select className="field" name="resource" required>
            {IMPORT_RESOURCES.map((item) => (
              <option key={item.value} value={item.value}>
                {t(locale, item.labelKey)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t(locale, "reference.rowsJson")}>
          <textarea className="field font-mono" name="rowsJson" rows={6} required defaultValue="[]" />
        </Field>
        <SubmitButton locale={locale}>{t(locale, "reference.import")}</SubmitButton>
      </MutationForm>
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
              />
              {section.form}
            </div>
          ),
        }))}
      />
    </div>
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
