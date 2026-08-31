import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { registerBodySchema } from "@/lib/apiContracts";

import { signUserToken } from "@/lib/jwt";
import { registerAppUser } from "@/lib/store";
import { parseJsonBody } from "@/lib/validate";

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, registerBodySchema);
  if (!parsed.ok) return parsed.error;

  try {
    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const user = await registerAppUser({
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
    });
    const token = await signUserToken(user.id);
    return NextResponse.json({ token, user }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not register";
    return NextResponse.json({ error: message, code: "REGISTER_FAILED" }, { status: 400 });
  }
}
