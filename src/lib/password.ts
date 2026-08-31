import bcrypt from "bcryptjs";

const BCRYPT_ROUNDS = 10;

export function looksLikeBcryptHash(value: string): boolean {
  return /^\$2[aby]\$\d{2}\$/.test(value);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export async function verifyPassword(plain: string, stored: string): Promise<boolean> {
  if (looksLikeBcryptHash(stored)) {
    return bcrypt.compare(plain, stored);
  }
  // Legacy plaintext rows — accept once, callers should rehash.
  return plain === stored;
}
