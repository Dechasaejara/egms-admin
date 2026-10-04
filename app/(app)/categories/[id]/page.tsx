import { redirect } from "next/navigation";

export default async function CategoryDetailRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/reference/categories/${id}`);
}
