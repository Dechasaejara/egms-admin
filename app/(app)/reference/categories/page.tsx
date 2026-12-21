import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import {
  listAdminReference,
  listAdminReferencePage,
} from "@/lib/api/admin";
import { CreateCategoryForm } from "@/components/forms/reference/ReferenceCreateForms";
import { EditCategoryForm } from "@/components/forms/EditCategoryForm";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { AdminReferenceRow } from "@/lib/api/types";
import { requireAdminPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { parseListPagination, toServerPagination } from "@/lib/list-pagination";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

function categoryName(item: AdminReferenceRow) {
  return {
    en: item.nameEn || item.name || item.code,
    am: item.nameAm || item.nativeName,
  };
}

export default async function ReferenceCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; pageSize?: string }>;
}) {
  const [params, { locale }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
    await requireAdminPage();
  const pagination = parseListPagination(params);
  const [categoriesPage, allCategories] = await Promise.all([
    query((token) =>
      listAdminReferencePage(token, "goods-categories", {
        page: pagination.page,
        pageSize: pagination.pageSize,
      }),
    ),
    query((token) => listAdminReference(token, "goods-categories")),
  ]);
  if (!categoriesPage.ok) {
    return <PageFailure locale={locale} error={categoriesPage.error} />;
  }
  if (!allCategories.ok) {
    return <PageFailure locale={locale} error={allCategories.error} />;
  }

  const rows = categoriesPage.data.data;
  const serverPagination = toServerPagination(
    categoriesPage.data.pageInfo,
    pagination.pageSize,
  );
  const parentById = new Map(
    allCategories.data.map((item) => [item.id, categoryName(item)]),
  );

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "categories.title")}
        description={t(locale, "categories.description")}
        meta={
          <span>
            {t(locale, "grid.recordCount", { count: serverPagination.totalItems })}
          </span>
        }
      />
      <PageListShell className="space-y-6">
        <DataGrid
          locale={locale}
          features={LIST_GRID_FEATURES}
          exportFilename="egms-categories"
          serverPagination={serverPagination}
          create={{
            label: t(locale, "categories.add"),
            title: t(locale, "categories.add"),
            description: t(locale, "categories.description"),
            form: (
              <CreateCategoryForm
                locale={locale}
                categories={allCategories}
                modal
              />
            ),
          }}
          edit={{
            title: t(locale, "categories.editTitle"),
            description: t(locale, "categories.editBody"),
            forms: Object.fromEntries(
              rows.map((category) => [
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
          rowIds={rows.map((item) => item.id)}
          viewHref="/reference/categories/{id}"
          searchValues={rows.map((item) =>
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
          rows={rows.map((item) => {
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
      </PageListShell>
    </>
  );
}
