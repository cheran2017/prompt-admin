import { NextResponse } from "next/server";

import { isAuthenticated } from "@/lib/auth";
import { deletePrompt, getPrompt, listPrompts, upsertPrompt } from "@/lib/store";
import type { Prompt } from "@/lib/types";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await listPrompts());
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as Partial<Prompt>;
  if (!body.title?.trim() || !body.promptText?.trim() || !body.type) {
    return NextResponse.json({ error: "title, type, and promptText are required" }, { status: 400 });
  }

  const id =
    body.id?.trim() ||
    `${body.type === "video" ? "vid" : "img"}-${body.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")}`;

  const existing = await getPrompt(id);
  const prompt: Prompt = {
    id,
    title: body.title.trim(),
    description: body.description?.trim() ?? "",
    category: body.category?.trim() || "Uncategorized",
    type: body.type,
    promptText: body.promptText.trim(),
    variables: body.variables ?? [],
    thumbnail: body.thumbnail?.trim() || "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800",
    exampleOutput:
      body.exampleOutput?.trim() ||
      body.thumbnail?.trim() ||
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200",
    supportedProviders:
      body.supportedProviders?.length
        ? body.supportedProviders
        : body.type === "video"
          ? ["gemini"]
          : ["chatgpt"],
    tags: body.tags ?? [],
    isPremium: Boolean(body.isPremium),
    createdAt: existing?.createdAt ?? new Date().toISOString(),
    popularity: body.popularity ?? existing?.popularity ?? 0,
    favoriteCount: body.favoriteCount ?? existing?.favoriteCount ?? 0,
    featured: Boolean(body.featured),
  };

  await upsertPrompt(prompt);
  return NextResponse.json(prompt, { status: existing ? 200 : 201 });
}

export async function DELETE(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }

  try {
    const ok = await deletePrompt(id);
    if (!ok) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not delete prompt";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
