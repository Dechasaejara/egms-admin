import { LineOperationsPage } from "@/features/operations/LineOperationsPage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function LineOperationsRoutePage({
  params,
}: {
  params: Promise<{ lineId: string }>;
}) {
  const [{ lineId }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  return (
    <LineOperationsPage
      locale={locale}
      actor={session.user}
      lineId={lineId}
    />
  );
}
