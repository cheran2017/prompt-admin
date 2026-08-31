import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { rateLimit } from "@/lib/rateLimit";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function limitedPath(pathname: string): string | null {
  if (pathname.startsWith("/api/v1/auth/")) return "auth";
  if (pathname === "/api/v1/reports") return "reports";
  if (pathname === "/api/v1/me/unlock-grants") return "unlock-grants";
  return null;
}

export function middleware(request: NextRequest) {
  if (request.method === "OPTIONS") {
    return new NextResponse(null, { status: 204, headers: corsHeaders });
  }

  const pathKey = limitedPath(request.nextUrl.pathname);
  if (pathKey && request.method !== "GET") {
    const result = rateLimit(request, pathKey, 30, 60_000);
    if (!result.ok) {
      return NextResponse.json(
        { error: "Too many requests", code: "RATE_LIMITED" },
        {
          status: 429,
          headers: {
            ...corsHeaders,
            "Retry-After": String(result.retryAfterSec),
          },
        },
      );
    }
  }

  const response = NextResponse.next();
  for (const [key, value] of Object.entries(corsHeaders)) {
    response.headers.set(key, value);
  }
  return response;
}

export const config = {
  matcher: "/api/v1/:path*",
};
