import crypto from "node:crypto";

/**
 * RFC 7636 / RFC 8252 PKCE (Proof Key for Code Exchange) with S256 implementation.
 */

// Character set permitted by RFC 7636 Section 4.1: [A-Z] / [a-z] / [0-9] / "-" / "." / "_" / "~"
const UNRESERVED_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";

/**
 * Generates a cryptographically random code_verifier string.
 * Minimum 43 characters, maximum 128 characters. Default: 64 characters.
 */
export function generateCodeVerifier(length = 64): string {
  if (length < 43 || length > 128) {
    throw new Error("Panjang code_verifier harus antara 43 hingga 128 karakter (RFC 7636).");
  }

  const randomBytes = crypto.randomBytes(length);
  let verifier = "";
  for (let i = 0; i < length; i++) {
    verifier += UNRESERVED_CHARS[randomBytes[i] % UNRESERVED_CHARS.length];
  }
  return verifier;
}

/**
 * Converts a buffer or string to URL-safe Base64 (base64url) without padding.
 */
function base64UrlEncode(buffer: Buffer): string {
  return buffer
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/**
 * Generates an RFC 7636 S256 code_challenge from a code_verifier:
 * code_challenge = BASE64URL-ENCODE(SHA256(ASCII(code_verifier)))
 */
export function generateCodeChallenge(verifier: string): string {
  if (!verifier || verifier.length < 43) {
    throw new Error("code_verifier tidak valid untuk membuat challenge.");
  }

  const hash = crypto.createHash("sha256").update(verifier, "ascii").digest();
  return base64UrlEncode(hash);
}

/**
 * Generates a cryptographically random, unguessable state string to prevent CSRF.
 */
export function generateState(length = 32): string {
  return crypto.randomBytes(length).toString("hex");
}

/**
 * Validates state using constant-time comparison to prevent timing attacks.
 */
export function validateState(expected: string, actual: string): boolean {
  if (!expected || !actual || expected.length !== actual.length) {
    return false;
  }

  const expectedBuf = Buffer.from(expected, "utf-8");
  const actualBuf = Buffer.from(actual, "utf-8");

  try {
    return crypto.timingSafeEqual(expectedBuf, actualBuf);
  } catch {
    return false;
  }
}
