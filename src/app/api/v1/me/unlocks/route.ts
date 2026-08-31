import { NextResponse } from "next/server";
import { unlockBodySchema } from "@/lib/apiContracts";

import { requireAppUser } from "@/lib/appAuth";
import { addUnlockWithGrant, listUnlockIds } from "@/lib/store";
import { parseJsonBody } from "@/lib/validate";

export async function GET(request: Request) {
  const auth = await requireAppUser(request);
  if (auth.error) return auth.error;
  return NextResponse.json({ items: await listUnlockIds(auth.user.id) });
}

export async function POST(request: Request) {
  const auth = await requireAppUser(request);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody(request, unlockBodySchema);
  if (!parsed.ok) return parsed.error;

  try {
    await addUnlockWithGrant(auth.user.id, parsed.data.promptId, parsed.data.grantToken);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not unlock";
    const status =
      message === "Prompt not found"
        ? 404
        : message.includes("grant")
          ? 403
          : 400;
    return NextResponse.json({ error: message, code: "UNLOCK_FAILED" }, { status });
  }
}
