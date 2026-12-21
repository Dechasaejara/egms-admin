import { SystemConfigDetailPage } from "@/features/system-config/SystemConfigDetailPage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function SystemConfigDetailRoutePage({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const [{ key }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  return (
    <SystemConfigDetailPage
      locale={locale}
      actor={session.user}
      configKey={key}
    />
  );
}
