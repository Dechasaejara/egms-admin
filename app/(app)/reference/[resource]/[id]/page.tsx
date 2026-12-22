import { notFound } from "next/navigation";
import { ReferenceDetailPage } from "@/features/reference/ReferenceDetailPage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { isReferenceSlug } from "@/features/reference/reference-resources";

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
  if (!isReferenceSlug(resource)) notFound();

  return (
    <ReferenceDetailPage
      locale={locale}
      actor={session.user}
      slug={resource}
      id={id}
    />
  );
}
