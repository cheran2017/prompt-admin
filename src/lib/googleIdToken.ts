import { createRemoteJWKSet, jwtVerify } from "jose";

const GOOGLE_ISSUERS = new Set(["https://accounts.google.com", "accounts.google.com"]);
const googleJwks = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

export type GoogleIdTokenClaims = {
  sub: string;
  email: string;
  email_verified: boolean;
  name: string;
  picture?: string;
};

function googleClientId(): string {
  const id = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!id) {
    throw new Error("GOOGLE_CLIENT_ID is not configured");
  }
  return id;
}

export async function verifyGoogleIdToken(idToken: string): Promise<GoogleIdTokenClaims> {
  const { payload } = await jwtVerify(idToken, googleJwks, {
    audience: googleClientId(),
  });

  const iss = typeof payload.iss === "string" ? payload.iss : "";
  if (!GOOGLE_ISSUERS.has(iss)) {
    throw new Error("Invalid Google token issuer");
  }

  const sub = typeof payload.sub === "string" ? payload.sub : "";
  const email = typeof payload.email === "string" ? payload.email : "";
  if (!sub || !email) {
    throw new Error("Google token missing subject or email");
  }

  const emailVerified = payload.email_verified === true || payload.email_verified === "true";
  if (!emailVerified) {
    throw new Error("Google email is not verified");
  }

  return {
    sub,
    email,
    email_verified: true,
    name: typeof payload.name === "string" && payload.name.trim() ? payload.name : email,
    picture: typeof payload.picture === "string" ? payload.picture : undefined,
  };
}
