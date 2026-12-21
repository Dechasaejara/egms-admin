import { StampReconciliationsListPage } from "@/features/stamp-reconciliations/StampReconciliationsListPage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function StampReconciliationsRoutePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  return (
    <StampReconciliationsListPage
      locale={locale}
      actor={session.user}
      params={params}
    />
  );
}
