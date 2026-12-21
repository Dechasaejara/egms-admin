import { SystemConfigRevisionPage } from "@/features/system-config/SystemConfigRevisionPage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function SystemConfigRevisionRoutePage({
  params,
}: {
  params: Promise<{ key: string; version: string }>;
}) {
  const [{ key, version }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  return (
    <SystemConfigRevisionPage
      locale={locale}
      actor={session.user}
      configKey={key}
      version={version}
    />
  );
}
