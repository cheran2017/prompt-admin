import { NextResponse } from "next/server";

import { requireAppUser } from "@/lib/appAuth";
import { getOrCreateSubscription } from "@/lib/store";

export async function GET(request: Request) {
  const auth = await requireAppUser(request);
  if (auth.error) return auth.error;
  return NextResponse.json(await getOrCreateSubscription(auth.user.id));
}
