import { EdgeDeviceDetailPage } from "@/features/edge/EdgeDeviceDetailPage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function EdgeDeviceRoutePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, query, { locale, session }] = await Promise.all([
    params,
    searchParams,
    loadPageBootstrap(),
  ]);
  return (
    <EdgeDeviceDetailPage
      locale={locale}
      actor={session.user}
      deviceId={id}
      params={query}
    />
  );
}
