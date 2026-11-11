import { notFound } from "next/navigation";
import { ReferenceListPage } from "@/components/reference/ReferencePages";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { isReferenceSlug } from "@/lib/reference-resources";

export default async function ReferenceResourcePage({
  params,
}: {
  params: Promise<{ resource: string }>;
}) {
  const [{ resource }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!isReferenceSlug(resource)) notFound();

    const admin = hasAdminSystem(user);

  return <ReferenceListPage locale={locale} slug={resource} admin={admin} />;
}
