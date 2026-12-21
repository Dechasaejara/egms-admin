import { redirect } from "next/navigation";
import { stampOrderPath } from "@/lib/stamp-nav";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function LegacyStampLineRedirectPage({
  params,
}: {
  params: Promise<{ id: string; itemId: string }>;
}) {
  const [{ id }] = await Promise.all([params, loadPageBootstrap()]);
  redirect(stampOrderPath(id));
}
