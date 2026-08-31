import { NextResponse } from "next/server";

import { categoryBodySchema, categoriesQuerySchema } from "@/lib/apiContracts";
import { isAuthenticated } from "@/lib/auth";
import {
  deleteCategory,
  listCategories,
  upsertCategory,
} from "@/lib/store";
import { parseJsonBody, parseSearchParams } from "@/lib/validate";
import type { PromptType } from "@/lib/types";

export async function GET(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const parsed = parseSearchParams(url, categoriesQuerySchema);
  if (!parsed.ok) return parsed.error;

  const items = await listCategories(parsed.data.type as PromptType | undefined);
  return NextResponse.json(items);
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = await parseJsonBody(request, categoryBodySchema);
  if (!parsed.ok) return parsed.error;

  try {
    const isUpdate = Boolean(parsed.data.id);
    const saved = await upsertCategory({
      id: parsed.data.id,
      name: parsed.data.name,
      type: parsed.data.type,
      icon: parsed.data.icon,
      sortOrder: parsed.data.sortOrder,
    });
    return NextResponse.json(saved, { status: isUpdate ? 200 : 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save category";
    return NextResponse.json({ error: message }, { status: 400 });
  }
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
    const ok = await deleteCategory(id);
    if (!ok) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not delete category";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
