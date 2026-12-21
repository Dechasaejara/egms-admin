import { VerificationScanDetailPage } from "@/features/verification/VerificationScanDetailPage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function VerificationScanDetailRoutePage({
  params,
  searchParams,
}: {
  params: Promise<{ scanId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ scanId }, query, { locale, session }] = await Promise.all([
    params,
    searchParams,
    loadPageBootstrap(),
  ]);
  return (
    <VerificationScanDetailPage
      locale={locale}
      actor={session.user}
      scanId={scanId}
      params={query}
    />
  );
}
