import { SignJWT, jwtVerify } from "jose";

const issuer = "promptvault";
const adminIssuer = "promptvault-admin";

function secretKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret?.trim()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET is required");
    }
    return new TextEncoder().encode("promptvault-dev-jwt-secret-change-me");
  }
  return new TextEncoder().encode(secret.trim());
}

export async function signUserToken(userId: string): Promise<string> {
  return new SignJWT({ sub: userId, role: "user" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(issuer)
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secretKey());
}

export async function verifyUserToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), { issuer });
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export async function signAdminToken(adminId: string): Promise<string> {
  return new SignJWT({ sub: adminId, role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(adminIssuer)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secretKey());
}

export async function verifyAdminToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), { issuer: adminIssuer });
    if (payload.role !== "admin") return null;
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export function bearerToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (!header?.toLowerCase().startsWith("bearer ")) return null;
  const token = header.slice(7).trim();
  return token || null;
}
