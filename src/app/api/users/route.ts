import { NextResponse } from "next/server";

import { isAuthenticated } from "@/lib/auth";
import { deleteUser, getUser, listUsers, setUserStatus, upsertUser } from "@/lib/store";
import { isUserStatus, type User } from "@/lib/types";

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await listUsers());
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as Partial<User>;
  if (!body.name?.trim() || !body.email?.trim()) {
    return NextResponse.json({ error: "name and email are required" }, { status: 400 });
  }
  if (body.status && !isUserStatus(body.status)) {
    return NextResponse.json({ error: "invalid status" }, { status: 400 });
  }

  const id = body.id?.trim() || `user-${slugify(body.email) || "account"}`;
  const existing = await getUser(id);
  const user: User = {
    id,
    name: body.name.trim(),
    email: body.email.trim(),
    status: body.status ?? existing?.status ?? "active",
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };

  try {
    const saved = await upsertUser(user);
    return NextResponse.json(saved, { status: existing ? 200 : 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save user";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as { id?: string; status?: string };
  if (!body.id || !isUserStatus(body.status)) {
    return NextResponse.json({ error: "id and status are required" }, { status: 400 });
  }

  const updated = await setUserStatus(body.id, body.status);
  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(updated);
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

  const ok = await deleteUser(id);
  if (!ok) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
