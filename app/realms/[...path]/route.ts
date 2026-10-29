import type { NextRequest } from "next/server";
import { proxyKeycloakRequest } from "@/lib/keycloak-proxy";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ path: string[] }> };

async function handle(request: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params;
  return proxyKeycloakRequest(request, path);
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
export const OPTIONS = handle;
