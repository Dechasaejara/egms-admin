import { listAdminReference } from "@/lib/api/admin";
import { CreateCategoryForm } from "@/components/forms/reference/ReferenceCreateForms";
import { ReferenceImportForm } from "@/components/forms/reference/ReferenceImportForm";
import { EditCategoryForm } from "@/components/forms/EditCategoryForm";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { DetailPanel } from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { AdminReferenceRow } from "@/lib/api/types";
import { requireAdminPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

function categoryName(item: AdminReferenceRow) {
  return {
    en: item.nameEn || item.name || item.code,
    am: item.nameAm || item.nativeName,
  };
}

export default async function CategoriesPage() {
  const locale = await getLocale();
  const { allowed: admin } = await requireAdminPage();
  const categories = await query((token) =>
    listAdminReference(token, "goods-categories"),
  );
  if (!categories.ok) {
    return <PageFailure locale={locale} error={categories.error} />;
  }

  const parentById = new Map(
    categories.data.map((item) => [item.id, categoryName(item)]),
  );

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "categories.title")}
        description={t(locale, "categories.description")}
      />
      <div className="detail-list-shell space-y-6">
       
        <DataGrid
          locale={locale}
          features={{ filters: true, selection: true }}
          exportFilename="egms-categories"
          create={{
            label: t(locale, "categories.add"),
            title: t(locale, "categories.add"),
            description: t(locale, "categories.description"),
            form: <CreateCategoryForm locale={locale} categories={categories} modal />,
          }}
          edit={{
            title: t(locale, "categories.editTitle"),
            description: t(locale, "categories.editBody"),
            forms: Object.fromEntries(
              categories.data.map((category) => [
                category.id,
                <EditCategoryForm
                  key={category.id}
                  locale={locale}
                  category={category}
                  modal
                />,
              ]),
            ),
          }}
          rowIds={categories.data.map((item) => item.id)}
          viewHref="/categories/{id}"
          searchValues={categories.data.map((item) =>
            [
              item.nameEn,
              item.nameAm,
              item.name,
              item.code,
              item.status,
              item.descriptionEn,
              item.descriptionAm,
            ]
              .filter(Boolean)
              .join(" "),
          )}
          columns={[
            t(locale, "common.name"),
            t(locale, "common.code"),
            t(locale, "reference.parent"),
            t(locale, "reference.exciseable"),
            t(locale, "common.status"),
          ]}
          empty={t(locale, "categories.empty")}
          rows={categories.data.map((item) => {
            const name = categoryName(item);
            const parent = item.parentId ? parentById.get(item.parentId) : undefined;
            return [
              <BilingualName key={`${item.id}-n`} en={name.en} am={name.am} locale={locale} />,
              <span key={`${item.id}-c`} className="font-mono">
                {item.code}
              </span>,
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
              item.isExciseable ? t(locale, "reference.exciseable") : "—",
              <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
            ];
          })}
        />
      </div>
    </>
  );
}
