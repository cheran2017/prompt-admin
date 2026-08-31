import { NextResponse } from "next/server";
import { promptIdBodySchema } from "@/lib/apiContracts";

import { requireAppUser } from "@/lib/appAuth";
import { issueUnlockGrant } from "@/lib/store";
import { parseJsonBody } from "@/lib/validate";

export async function POST(request: Request) {
  const auth = await requireAppUser(request);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody(request, promptIdBodySchema);
  if (!parsed.ok) return parsed.error;

  try {
    const grant = await issueUnlockGrant(auth.user.id, parsed.data.promptId);
    return NextResponse.json(grant, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not issue grant";
    const status =
      message === "Prompt not found"
        ? 404
        : message.includes("AdMob")
          ? 403
          : 400;
    return NextResponse.json({ error: message, code: "GRANT_FAILED" }, { status });
  }
}
