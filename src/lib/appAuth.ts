import { NextResponse } from "next/server";

import { bearerToken, verifyUserToken } from "@/lib/jwt";
import { getActiveUserById } from "@/lib/store";
import type { User } from "@/lib/types";

export async function requireAppUser(request: Request): Promise<
  { user: User; error?: never } | { user?: never; error: NextResponse }
> {
  const token = bearerToken(request);
  if (!token) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  const userId = await verifyUserToken(token);
  if (!userId) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  try {
    const user = await getActiveUserById(userId);
    if (!user) {
      return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
    }
    return { user };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unauthorized";
    return { error: NextResponse.json({ error: message }, { status: 401 }) };
  }
}

export async function optionalAppUserId(request: Request): Promise<string | null> {
  const token = bearerToken(request);
  if (!token) return null;
  return verifyUserToken(token);
}
