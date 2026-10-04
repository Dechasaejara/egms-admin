import { getApiBaseUrl } from "@/lib/api/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ticket = new URL(request.url).searchParams.get("ticket")?.trim();
  if (!ticket) {
    return new Response("Missing stream ticket.", { status: 400 });
  }

  const upstream = await fetch(
    `${getApiBaseUrl()}/notifications/stream?ticket=${encodeURIComponent(ticket)}`,
    {
      headers: { Accept: "text/event-stream" },
      cache: "no-store",
    },
  );

  if (!upstream.ok || !upstream.body) {
    return new Response(upstream.statusText || "Stream unavailable.", {
      status: upstream.status,
    });
  }

  return new Response(upstream.body, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
