import { notFound } from "next/navigation";
import { ReferenceDetailPage } from "@/components/reference/ReferencePages";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { isReferenceSlug } from "@/lib/reference-resources";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ReferenceResourceDetailPage({
  params,
}: {
  params: Promise<{ resource: string; id: string }>;
}) {
  const [{ resource, id }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!isReferenceSlug(resource)) notFound();

    const admin = hasAdminSystem(user);

  return <ReferenceDetailPage locale={locale} slug={resource} id={id} admin={admin} />;
}
