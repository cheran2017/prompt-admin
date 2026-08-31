import { NextResponse } from "next/server";
import { reportBodySchema } from "@/lib/apiContracts";

import { optionalAppUserId } from "@/lib/appAuth";
import { createReport, getPrompt } from "@/lib/store";
import { parseJsonBody } from "@/lib/validate";

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, reportBodySchema);
  if (!parsed.ok) return parsed.error;

  const prompt = await getPrompt(parsed.data.promptId);
  if (!prompt) {
    return NextResponse.json({ error: "Not found", code: "NOT_FOUND" }, { status: 404 });
  }

  const userId = await optionalAppUserId(request);

  try {
    const report = await createReport({
      promptId: parsed.data.promptId,
      reason: parsed.data.reason,
      userId,
    });
    return NextResponse.json(report, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create report";
    return NextResponse.json({ error: message, code: "REPORT_FAILED" }, { status: 400 });
  }
}
