import { NextResponse } from "next/server";
import { ApiError } from "@/lib/api/client";
import { downloadReportJob } from "@/features/reports/api";
import { canReadReports } from "@/lib/auth/permissions";
import { getSession, withAccessToken } from "@/lib/dal";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session || !canReadReports(session.user)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const file = await withAccessToken((token) => downloadReportJob(token, id));
    const buffer = Buffer.from(await file.blob.arrayBuffer());
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": file.contentType,
        "Content-Disposition": `attachment; filename="${file.filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    const message = error instanceof Error ? error.message : "Download failed";
    return NextResponse.json({ message }, { status: 502 });
  }
}
