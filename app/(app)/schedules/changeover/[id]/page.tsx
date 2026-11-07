import { redirect } from "next/navigation";

export default async function LegacyChangeoverWindowPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/schedules/maintenance/${id}`);
}
