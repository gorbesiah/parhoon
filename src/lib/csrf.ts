import { randomBytes } from "crypto";

// In-memory store for CSRF tokens (in production, use Redis or database)
const csrfTokens = new Map<string, number>();
const CSRF_TTL = 60 * 60 * 24; // 24 hours

export function generateCSRFToken(): string {
  const token = randomBytes(32).toString("hex");
  csrfTokens.set(token, Date.now());
  return token;
}

export function validateCSRFToken(token: string): boolean {
  const timestamp = csrfTokens.get(token);
  if (!timestamp) return false;

  // Clean up expired tokens
  if (Date.now() - timestamp > CSRF_TTL * 1000) {
    csrfTokens.delete(token);
    return false;
  }

  // Token is valid, remove it (one-time use)
  csrfTokens.delete(token);
  return true;
}

export function getCSRFTokenFromRequest(request: Request): string | null {
  const csrfToken = request.headers.get("x-csrf-token");
  return csrfToken ? csrfToken : null;
}