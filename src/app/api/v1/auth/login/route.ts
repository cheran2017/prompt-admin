import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { loginBodySchema } from "@/lib/apiContracts";

import { signUserToken } from "@/lib/jwt";
import { getUserByEmail } from "@/lib/store";
import { toPublicUser } from "@/lib/userPublic";
import { parseJsonBody } from "@/lib/validate";

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, loginBodySchema);
  if (!parsed.ok) return parsed.error;

  const record = await getUserByEmail(parsed.data.email);
  if (!record?.passwordHash) {
    return NextResponse.json({ error: "Invalid credentials", code: "UNAUTHORIZED" }, { status: 401 });
  }
  const ok = await bcrypt.compare(parsed.data.password, record.passwordHash);
  if (!ok) {
    return NextResponse.json({ error: "Invalid credentials", code: "UNAUTHORIZED" }, { status: 401 });
  }
  if (record.status !== "active") {
    return NextResponse.json({ error: "Account is not active", code: "UNAUTHORIZED" }, { status: 401 });
  }

  const user = toPublicUser(record);
  const token = await signUserToken(user.id);
  return NextResponse.json({ token, user });
}
