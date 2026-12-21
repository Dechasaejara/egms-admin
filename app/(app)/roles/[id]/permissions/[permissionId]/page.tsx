import { RolePermissionPage } from "@/features/roles/RolePermissionPage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function RolePermissionRoutePage({
  params,
}: {
  params: Promise<{ id: string; permissionId: string }>;
}) {
  const [{ id, permissionId }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  return (
    <RolePermissionPage
      locale={locale}
      actor={session.user}
      id={id}
      permissionId={permissionId}
    />
  );
}
