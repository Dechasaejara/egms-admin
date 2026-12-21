import { ApiError, apiStream } from "@/lib/api/client";
import { canAccessAdminPortal } from "@/lib/auth/permissions";
import { getSession } from "@/lib/dal";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session || !canAccessAdminPortal(session.user)) {
    return new Response("Unauthorized.", { status: 401 });
  }

  const ticket = new URL(request.url).searchParams.get("ticket")?.trim();
  if (!ticket) {
    return new Response("Missing stream ticket.", { status: 400 });
  }

  try {
    const upstream = await apiStream("/notifications/stream", {
      query: { ticket },
      timeoutMs: 0,
    });
    if (!upstream.body) {
      return new Response("Stream unavailable.", { status: 502 });
    }
    return new Response(upstream.body, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    if (error instanceof ApiError) {
      return new Response(error.message, { status: error.status });
    }
    throw error;
  }
}
