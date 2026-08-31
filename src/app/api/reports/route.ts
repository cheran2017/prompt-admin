import { NextResponse } from "next/server";

import { isAuthenticated } from "@/lib/auth";
import { listReports, setReportStatus } from "@/lib/store";
import type { PromptReport } from "@/lib/types";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await listReports());
}

export async function PATCH(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as { id?: string; status?: PromptReport["status"] };
  if (!body.id || (body.status !== "open" && body.status !== "resolved")) {
    return NextResponse.json({ error: "id and status are required" }, { status: 400 });
  }

  const updated = await setReportStatus(body.id, body.status);
  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(updated);
}
