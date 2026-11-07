import { NextResponse } from "next/server";
import { listOrganizationsForHeader } from "@/lib/api/organizations";
import { ApiError } from "@/lib/api/client";
import { needsOrganizationScopePicker } from "@/lib/auth/permissions";
import { getSession, withAccessToken } from "@/lib/dal";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!needsOrganizationScopePicker(session.user)) {
    return NextResponse.json([]);
  }

  try {
    const organizations = await withAccessToken((token) =>
      listOrganizationsForHeader(token),
    );
    return NextResponse.json(organizations);
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
