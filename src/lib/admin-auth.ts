import crypto from "crypto";

const VALID_TOKENS = new Map<string, number>();

export function createAdminToken(): { token: string; expires: number } {
  const token = crypto.randomBytes(32).toString("hex");
  const expires = Date.now() + 8 * 60 * 60 * 1000;
  VALID_TOKENS.set(token, expires);
  // Limpiar tokens viejos
  for (const [t, exp] of VALID_TOKENS) {
    if (exp < Date.now()) VALID_TOKENS.delete(t);
  }
  return { token, expires };
}

export function verifyAdminToken(token: string | null | undefined): boolean {
  if (!token) return false;
  const expires = VALID_TOKENS.get(token);
  if (!expires || expires < Date.now()) {
    VALID_TOKENS.delete(token);
    return false;
  }
  return true;
}
