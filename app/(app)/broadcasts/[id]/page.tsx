import { BroadcastDetailPage } from "@/features/broadcasts/BroadcastDetailPage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function BroadcastDetailRoutePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  return (
    <BroadcastDetailPage
      locale={locale}
      actor={session.user}
      broadcastId={id}
    />
  );
}
