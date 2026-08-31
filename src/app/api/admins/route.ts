import { NextResponse } from "next/server";

import { isAuthenticated } from "@/lib/auth";
import { deleteAdmin, getAdmin, listAdmins, setAdminStatus, upsertAdmin } from "@/lib/store";
import { isUserStatus, type AdminUser, type UserStatus } from "@/lib/types";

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
  return NextResponse.json(await listAdmins());
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as Partial<AdminUser> & { password?: string };
  if (!body.name?.trim() || !body.email?.trim()) {
    return NextResponse.json({ error: "name and email are required" }, { status: 400 });
  }
  if (body.status && !isUserStatus(body.status)) {
    return NextResponse.json({ error: "invalid status" }, { status: 400 });
  }

  const id = body.id?.trim() || `admin-${slugify(body.email) || "account"}`;
  const existing = await getAdmin(id);
  const status: UserStatus = body.status ?? existing?.status ?? "active";

  try {
    const saved = await upsertAdmin({
      id,
      name: body.name.trim(),
      email: body.email.trim(),
      status,
      password: body.password,
    });
    return NextResponse.json(saved, { status: existing ? 200 : 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save admin";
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

  try {
    const updated = await setAdminStatus(body.id, body.status);
    if (!updated) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update admin";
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
    const ok = await deleteAdmin(id);
    if (!ok) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not delete admin";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
