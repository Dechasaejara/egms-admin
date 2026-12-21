import {
  parseAccessRolesTab,
  RolesListView,
} from "@/features/roles/components/RolesListView";
import { loadRolesListModel } from "@/features/roles/load-roles-list";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function RolesRoutePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const model = await loadRolesListModel(session.user);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }
  return (
    <RolesListView
      locale={locale}
      tab={parseAccessRolesTab(params.tab)}
      roles={model.data.roles}
      permissions={model.data.permissions}
      permissionsError={model.data.permissionsError}
      canCreate={model.data.canCreate}
    />
  );
}
