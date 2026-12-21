import "server-only";

import { listAdminReference, listNotificationTemplates } from "@/lib/api/admin";
import type { NotificationTemplate, Paginated } from "@/lib/api/types";
import {
  listTemplatesQuerySchema,
  notificationTemplateSchema,
  type ListTemplatesQuery,
} from "@/features/templates/schemas";

function logTemplateParseFailure(scope: string, error: unknown) {
  console.error(`Notification template ${scope} failed schema parse`, error);
}

function keepTemplate(
  scope: string,
  row: NotificationTemplate,
): NotificationTemplate {
  const parsed = notificationTemplateSchema.safeParse(row);
  if (!parsed.success) {
    logTemplateParseFailure(scope, parsed.error.flatten());
  }
  return row;
}

function paginateRows<T>(rows: T[], page: number, pageSize: number): Paginated<T> {
  const totalItems = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize) || 1);
  const currentPage = Math.min(Math.max(page, 1), totalPages);
  const start = (currentPage - 1) * pageSize;
  return {
    data: rows.slice(start, start + pageSize),
    pageInfo: {
      currentPage,
      pageSize,
      totalPages,
      totalItems,
      hasNextPage: currentPage < totalPages,
      hasPreviousPage: currentPage > 1,
    },
  };
}

export async function listNotificationTemplatesForFeature(
  token: string,
  filters: ListTemplatesQuery | Record<string, unknown> = {},
): Promise<Paginated<NotificationTemplate>> {
  const query = listTemplatesQuerySchema.parse(filters);
  const rows = await listNotificationTemplates(token);
  return paginateRows(
    rows.map((row) => keepTemplate("list row", row)),
    query.page,
    query.pageSize,
  );
}

export function listTemplateLanguagesForFeature(token: string) {
  return listAdminReference(token, "languages");
}

export { listAdminReference, listNotificationTemplates };
