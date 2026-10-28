import { redirect } from "next/navigation";

/** Legacy path — FRONTEND_AUTH.md uses `/callback`. */
export default async function LegacyOidcCallbackPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) value.forEach((v) => query.append(key, v));
    else query.set(key, value);
  }
  const q = query.toString();
  redirect(q ? `/callback?${q}` : "/callback");
}
