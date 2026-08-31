import { cookies } from "next/headers";

import { signAdminToken, verifyAdminToken } from "@/lib/jwt";
import { getActiveAdminById } from "@/lib/store";

const COOKIE = "pv_admin_session";

export function getAdminCredentials() {
  return {
    email: process.env.ADMIN_EMAIL ?? "admin@promptvault.local",
    password: process.env.ADMIN_PASSWORD ?? "admin123",
  };
}

export async function isAuthenticated(): Promise<boolean> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return false;
  const adminId = await verifyAdminToken(token);
  if (!adminId) return false;
  const admin = await getActiveAdminById(adminId);
  return Boolean(admin);
}

export async function setAuthenticated(adminId: string | null): Promise<void> {
  const jar = await cookies();
  if (!adminId) {
    jar.delete(COOKIE);
    return;
  }
  const token = await signAdminToken(adminId);
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    secure: process.env.NODE_ENV === "production",
  });
}
