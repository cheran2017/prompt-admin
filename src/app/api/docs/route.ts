import { NextResponse } from "next/server";

import { isAuthenticated } from "@/lib/auth";
import { loadOpenApiSpecs } from "@/lib/openapi";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await loadOpenApiSpecs());
}
