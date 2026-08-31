import { NextResponse } from "next/server";

import { setAuthenticated } from "@/lib/auth";
import { verifyAdminLogin } from "@/lib/store";

export async function POST(request: Request) {
  const body = (await request.json()) as { email?: string; password?: string };

  if (!body.email || !body.password) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  const admin = await verifyAdminLogin(body.email, body.password);
  if (!admin) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  await setAuthenticated(admin.id);
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  await setAuthenticated(null);
  return NextResponse.json({ ok: true });
}
