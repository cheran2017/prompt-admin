import { NextResponse } from "next/server";

import { categoriesQuerySchema } from "@/lib/apiContracts";
import { listCategories } from "@/lib/store";
import { parseSearchParams } from "@/lib/validate";
import type { PromptType } from "@/lib/types";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = parseSearchParams(url, categoriesQuerySchema);
  if (!parsed.ok) return parsed.error;

  const items = await listCategories(parsed.data.type as PromptType | undefined);
  return NextResponse.json({ items });
}
