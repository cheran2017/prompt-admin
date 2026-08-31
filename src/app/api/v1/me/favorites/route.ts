import { NextResponse } from "next/server";
import { promptIdBodySchema } from "@/lib/apiContracts";

import { requireAppUser } from "@/lib/appAuth";
import { addFavorite, listFavoriteIds, removeFavorite } from "@/lib/store";
import { parseJsonBody } from "@/lib/validate";

export async function GET(request: Request) {
  const auth = await requireAppUser(request);
  if (auth.error) return auth.error;
  return NextResponse.json({ items: await listFavoriteIds(auth.user.id) });
}

export async function POST(request: Request) {
  const auth = await requireAppUser(request);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody(request, promptIdBodySchema);
  if (!parsed.ok) return parsed.error;

  try {
    await addFavorite(auth.user.id, parsed.data.promptId);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not favorite";
    const status = message === "Prompt not found" ? 404 : 400;
    return NextResponse.json({ error: message, code: "FAVORITE_FAILED" }, { status });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAppUser(request);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const promptId = searchParams.get("promptId")?.trim();
  if (!promptId) {
    return NextResponse.json({ error: "promptId is required", code: "INVALID_BODY" }, { status: 400 });
  }

  const ok = await removeFavorite(auth.user.id, promptId);
  if (!ok) {
    return NextResponse.json({ error: "Not found", code: "NOT_FOUND" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
