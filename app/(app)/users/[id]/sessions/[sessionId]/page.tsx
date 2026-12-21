import { UserSessionPage } from "@/features/users/UserSessionPage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function UserSessionRoutePage({
  params,
}: {
  params: Promise<{ id: string; sessionId: string }>;
}) {
  const [{ id, sessionId }, { locale }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);

  return <UserSessionPage locale={locale} id={id} sessionId={sessionId} />;
}
