import { notFound } from "next/navigation";
import { ReferenceListPage } from "@/features/reference/ReferenceListPage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { isReferenceSlug } from "@/features/reference/reference-resources";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ReferenceResourcePage({
  params,
  searchParams,
}: {
  params: Promise<{ resource: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ resource }, query, { locale, session }] = await Promise.all([
    params,
    searchParams,
    loadPageBootstrap(),
  ]);
  if (!isReferenceSlug(resource)) notFound();

  return (
    <ReferenceListPage
      locale={locale}
      actor={session.user}
      slug={resource}
      params={query}
    />
  );
}
