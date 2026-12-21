import { redirect } from "next/navigation";
import { stampOrderPath } from "@/lib/stamp-nav";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function LegacyStampLineRedirectPage({
  params,
}: {
  params: Promise<{ id: string; itemId: string }>;
}) {
  const { id } = await params;
  redirect(stampOrderPath(id));
}
