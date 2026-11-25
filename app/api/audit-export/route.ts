import { NextResponse } from "next/server";
import { ApiError } from "@/lib/api/client";
import { exportAuditEvents } from "@/lib/api/audit";
import { isAuditDateRangeValid } from "@/lib/audit-query";
import { canAccessAdminPortal, canReadAdminAudit } from "@/lib/auth/permissions";
import { getSession, withAccessToken } from "@/lib/dal";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session || !canAccessAdminPortal(session.user) || !canReadAdminAudit(session.user)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const url = new URL(request.url);
  const from = url.searchParams.get("from") ?? "";
  const to = url.searchParams.get("to") ?? "";
  const organizationId = url.searchParams.get("organizationId") ?? undefined;
  if (!from || !to) {
    return NextResponse.json({ error: "from and to are required" }, { status: 400 });
  }
  if (!isAuditDateRangeValid(from, to)) {
    return NextResponse.json(
      { error: "Date range must be 1–92 days inclusive." },
      { status: 400 },
    );
  }

  try {
    const payload = await withAccessToken((token) =>
      exportAuditEvents(token, { from, to, organizationId }),
    );
    return new NextResponse(JSON.stringify(payload, null, 2), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": "attachment; filename=audit-events.json",
      },
    });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
