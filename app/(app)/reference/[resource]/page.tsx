import { notFound } from "next/navigation";
import { ReferenceListPage } from "@/components/reference/ReferencePages";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { getLocale } from "@/lib/i18n/server";
import { isReferenceSlug } from "@/lib/reference-resources";

export default async function ReferenceResourcePage({
  params,
}: {
  params: Promise<{ resource: string }>;
}) {
  const locale = await getLocale();
  const { resource } = await params;
  if (!isReferenceSlug(resource)) notFound();

  const { user } = await requireSession();
  const admin = hasAdminSystem(user);

  return <ReferenceListPage locale={locale} slug={resource} admin={admin} />;
}
