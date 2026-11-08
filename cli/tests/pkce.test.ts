import test from "node:test";
import assert from "node:assert";
import { generateCodeVerifier, generateCodeChallenge, generateState, validateState } from "../src/lib/auth/pkce.js";

test("PKCE code_verifier conforms to RFC 7636 constraints", () => {
  // Test default length
  const verifier = generateCodeVerifier();
  assert.strictEqual(verifier.length, 64);
  assert.match(verifier, /^[A-Za-z0-9\-._~]+$/);

  // Test custom length within bounds
  const shortVerifier = generateCodeVerifier(43);
  assert.strictEqual(shortVerifier.length, 43);

  const longVerifier = generateCodeVerifier(128);
  assert.strictEqual(longVerifier.length, 128);

  // Rejects out of bound lengths
  assert.throws(() => generateCodeVerifier(42));
  assert.throws(() => generateCodeVerifier(129));
});

test("PKCE code_challenge produces correct S256 base64url value", () => {
  // RFC 7636 Appendix B test vector:
  // verifier: dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk
  // challenge: E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM
  const rfcVerifier = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
  const expectedChallenge = "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM";

  const challenge = generateCodeChallenge(rfcVerifier);
  assert.strictEqual(challenge, expectedChallenge);
});

test("OAuth state generation and constant-time validation", () => {
  const state = generateState(32);
  assert.strictEqual(state.length, 64); // 32 bytes in hex = 64 hex chars

  // Valid match
  assert.strictEqual(validateState(state, state), true);

  // Mismatched state must be rejected
  const fakeState = generateState(32);
  assert.strictEqual(validateState(state, fakeState), false);
  assert.strictEqual(validateState(state, ""), false);
  assert.strictEqual(validateState(state, "short"), false);
});
