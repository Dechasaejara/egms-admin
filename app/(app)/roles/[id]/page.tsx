import { RoleDetailView } from "@/features/roles/components/RoleDetailView";
import { loadRoleDetailModel } from "@/features/roles/load-role-detail";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function RoleDetailRoutePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const model = await loadRoleDetailModel(id, session.user);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }
  return (
    <RoleDetailView
      locale={locale}
      roleId={id}
      role={model.data.role}
      permissions={model.data.permissions}
      assigned={model.data.assigned}
    />
  );
}
