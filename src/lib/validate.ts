import { NextResponse } from "next/server";
import type { z } from "zod";

import { parseOrError } from "@/lib/apiContracts";

export function jsonError(error: string, status: number, code?: string) {
  return NextResponse.json({ error, code }, { status });
}

export async function parseJsonBody<T>(
  request: Request,
  schema: z.ZodType<T>,
): Promise<{ ok: true; data: T } | { ok: false; error: NextResponse }> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { ok: false, error: jsonError("Invalid JSON body", 400, "INVALID_JSON") };
  }
  const parsed = parseOrError(schema, raw);
  if (!parsed.ok) {
    return { ok: false, error: jsonError(parsed.error, 400, "INVALID_BODY") };
  }
  return { ok: true, data: parsed.data };
}

export function parseSearchParams<T>(
  url: URL,
  schema: z.ZodType<T>,
): { ok: true; data: T } | { ok: false; error: NextResponse } {
  const obj = Object.fromEntries(url.searchParams.entries());
  const parsed = parseOrError(schema, obj);
  if (!parsed.ok) {
    return { ok: false, error: jsonError(parsed.error, 400, "INVALID_QUERY") };
  }
  return { ok: true, data: parsed.data };
}
