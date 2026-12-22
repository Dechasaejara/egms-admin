import "server-only";

import type { AuthUser } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import {
  listCategoriesForFeature,
  listCategoriesPageForFeature,
} from "@/features/reference/api";
import { categoryName } from "@/features/reference/reference-display";
import { parseListCategoriesQuery } from "@/features/reference/schemas";
import { ReferencePagedGrid } from "@/features/reference/components/ReferencePagedGrid";
import { CreateCategoryForm } from "@/features/reference/forms/ReferenceCreateForms";
import { EditCategoryForm } from "@/features/reference/forms/EditCategoryForm";
import { BilingualName } from "@/components/ui/Bilingual";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { parseListPagination, toServerPagination } from "@/lib/list-pagination";
import { t, type Locale } from "@/lib/i18n";
import { query, type FeatureResult } from "@/lib/query";
import type { AdminReferenceRow } from "@/lib/api/types";

type CategoriesListModel = {
  rows: AdminReferenceRow[];
  allCategories: AdminReferenceRow[];
  page: number;
  pageSize: number;
  totalItems: number;
};

async function loadCategoriesListModel(
  actor: AuthUser,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<CategoriesListModel>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" };

  const pagination = parseListPagination(params);
  const queryInput = parseListCategoriesQuery({
    page: pagination.page,
    pageSize: pagination.pageSize,
  });
  const [categoriesPage, allCategories] = await Promise.all([
    query((token) =>
      listCategoriesPageForFeature(token, {
        page: queryInput.page,
        pageSize: queryInput.pageSize,
      }),
    ),
    query((token) => listCategoriesForFeature(token)),
  ]);
  if (!categoriesPage.ok) return { kind: "error", error: categoriesPage.error };
  if (!allCategories.ok) return { kind: "error", error: allCategories.error };

  const serverPagination = toServerPagination(
    categoriesPage.data.pageInfo,
    queryInput.pageSize,
    queryInput.page,
  );

  return {
    kind: "ok",
    data: {
      rows: categoriesPage.data.data,
      allCategories: allCategories.data,
      page: serverPagination.page,
      pageSize: serverPagination.pageSize,
      totalItems: serverPagination.totalItems,
    },
  };
}

export async function CategoriesListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadCategoriesListModel(actor, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { rows, allCategories, page, pageSize, totalItems } = model.data;
  const parentById = new Map(
    allCategories.map((item) => [item.id, categoryName(item)]),
  );
  const categoriesResult = { ok: true as const, data: allCategories };

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "categories.title")}
        description={t(locale, "categories.description")}
        meta={
          <span>
            {t(locale, "grid.recordCount", { count: totalItems })}
          </span>
        }
      />
      <PageListShell className="space-y-6">
        <ReferencePagedGrid
          locale={locale}
          exportFilename="egms-categories"
          create={{
            label: t(locale, "categories.add"),
            title: t(locale, "categories.add"),
            description: t(locale, "categories.description"),
            form: (
              <CreateCategoryForm
                locale={locale}
                categories={categoriesResult}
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
          page={page}
          pageSize={pageSize}
          totalItems={totalItems}
        />
      </PageListShell>
    </>
  );
}
