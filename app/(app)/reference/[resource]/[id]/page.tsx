import { notFound } from "next/navigation";
import { ReferenceDetailPage } from "@/components/reference/ReferencePages";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { getLocale } from "@/lib/i18n/server";
import { isReferenceSlug } from "@/lib/reference-resources";

export default async function ReferenceResourceDetailPage({
  params,
}: {
  params: Promise<{ resource: string; id: string }>;
}) {
  const locale = await getLocale();
  const { resource, id } = await params;
  if (!isReferenceSlug(resource)) notFound();

  const { user } = await requireSession();
  const admin = hasAdminSystem(user);

  return <ReferenceDetailPage locale={locale} slug={resource} id={id} admin={admin} />;
}
