import { notFound } from "next/navigation";
import { ReferenceDetailPage } from "@/components/reference/ReferencePages";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { isReferenceSlug } from "@/lib/reference-resources";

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
