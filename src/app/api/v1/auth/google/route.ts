import { NextResponse } from "next/server";
import { idTokenSchema } from "@/lib/apiContracts";

import { verifyGoogleIdToken } from "@/lib/googleIdToken";
import { signUserToken } from "@/lib/jwt";
import { upsertGoogleUser } from "@/lib/store";
import { parseJsonBody } from "@/lib/validate";

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, idTokenSchema);
  if (!parsed.ok) return parsed.error;

  try {
    const claims = await verifyGoogleIdToken(parsed.data.idToken);
    const user = await upsertGoogleUser({
      name: claims.name,
      email: claims.email,
      providerSub: claims.sub,
    });
    const token = await signUserToken(user.id);
    return NextResponse.json({ token, user });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not sign in";
    const status =
      message === "Account is not active"
        ? 401
        : message.includes("GOOGLE_CLIENT_ID")
          ? 500
          : 401;
    return NextResponse.json(
      { error: message, code: status === 401 ? "UNAUTHORIZED" : "CONFIG_ERROR" },
      { status },
    );
  }
}
