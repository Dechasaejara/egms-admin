import { StampReconciliationDetailPage } from "@/features/stamp-reconciliations/StampReconciliationDetailPage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function StampReconciliationDetailRoutePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, { locale, session }, sp] = await Promise.all([
    params,
    loadPageBootstrap(),
    searchParams,
  ]);
  return (
    <StampReconciliationDetailPage
      locale={locale}
      actor={session.user}
      reconciliationId={id}
      params={sp}
    />
  );
}
