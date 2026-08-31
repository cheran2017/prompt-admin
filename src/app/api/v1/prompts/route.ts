import { NextResponse } from "next/server";
import { promptsQuerySchema } from "@/lib/apiContracts";

import { listPromptsForApp } from "@/lib/store";
import { parseSearchParams } from "@/lib/validate";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = parseSearchParams(url, promptsQuerySchema);
  if (!parsed.ok) return parsed.error;

  const q = parsed.data;
  const result = await listPromptsForApp({
    type: q.type,
    category: q.category,
    featured: q.featured === "true" ? true : q.featured === "false" ? false : undefined,
    isPremium: q.isPremium === "true" ? true : q.isPremium === "false" ? false : undefined,
    query: q.query,
    sort: q.sort,
    page: q.page,
    pageSize: q.pageSize,
  });

  return NextResponse.json(result);
}
