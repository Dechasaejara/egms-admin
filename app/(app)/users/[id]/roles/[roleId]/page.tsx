import { UserRolePage } from "@/features/users/UserRolePage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function UserRoleRoutePage({
  params,
}: {
  params: Promise<{ id: string; roleId: string }>;
}) {
  const [{ id, roleId }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);

  return (
    <UserRolePage
      locale={locale}
      actor={session.user}
      id={id}
      roleId={roleId}
    />
  );
}
