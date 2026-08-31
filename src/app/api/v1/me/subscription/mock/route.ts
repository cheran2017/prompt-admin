import { NextResponse } from "next/server";
import { mockSubscriptionBodySchema } from "@/lib/apiContracts";

import { requireAppUser } from "@/lib/appAuth";
import { setMockPremiumSubscription } from "@/lib/store";
import { parseJsonBody } from "@/lib/validate";

export async function POST(request: Request) {
  const auth = await requireAppUser(request);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody(request, mockSubscriptionBodySchema);
  if (!parsed.ok) return parsed.error;

  const subscription = await setMockPremiumSubscription(auth.user.id, parsed.data.premium);
  return NextResponse.json(subscription);
}
