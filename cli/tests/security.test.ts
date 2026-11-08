import test from "node:test";
import assert from "node:assert";
import { redactSecrets } from "../src/lib/security/redactor.js";
import { sanitizeOutput } from "../src/lib/security/sanitize.js";

test("redactSecrets masks API keys, bearer tokens, JWTs, and refresh tokens", () => {
  const sampleLog = `
    Error: Failed connecting with Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.doNotLeakThisSignature
    Using API key sk-6c73303e4816cc31-7mt93u-9ca827ed on endpoint.
    URL: https://api.knowly.ai/callback?code=sec_code_123456789&state=abc123state
    Body: {"refresh_token": "rt_secret_token_value", "client_secret": "my_client_secret_value"}
  `;

  const redacted = redactSecrets(sampleLog);

  assert.doesNotMatch(redacted, /sk-6c73303e4816cc31/);
  assert.doesNotMatch(redacted, /doNotLeakThisSignature/);
  assert.doesNotMatch(redacted, /rt_secret_token_value/);
  assert.doesNotMatch(redacted, /my_client_secret_value/);
  assert.doesNotMatch(redacted, /sec_code_123456789/);

  assert.match(redacted, /\[REDACTED:API_KEY\]/);
  assert.match(redacted, /\[REDACTED:BEARER_TOKEN\]/);
  assert.match(redacted, /\[REDACTED\]/);
});

test("sanitizeOutput strips dangerous OSC sequences (clipboard injection)", () => {
  // OSC 52 clipboard injection attack payload: \x1b]52;c;c3RlYWwgdGhpcyE=\x07
  const maliciousOsc = "Normal text \x1b]52;c;c3RlYWwgdGhpcyE=\x07more text";
  const sanitized = sanitizeOutput(maliciousOsc);

  assert.strictEqual(sanitized, "Normal text more text");
  assert.doesNotMatch(sanitized, /\x1b\]52;/);
});

test("sanitizeOutput strips dangerous CSI sequences (cursor manipulation / clearing)", () => {
  // CSI cursor positioning & screen clearing: \x1b[2J \x1b[0;0H
  const maliciousCsi = "Before\x1b[2J\x1b[0;0HAfter";
  const sanitized = sanitizeOutput(maliciousCsi);

  assert.strictEqual(sanitized, "BeforeAfter");
  assert.doesNotMatch(sanitized, /\x1b\[2J/);
});

test("sanitizeOutput strips dangerous control characters while preserving formatting", () => {
  const textWithControl = "Line 1\x07\x08\x0b\nLine 2\tTabbed\r\nLine 3";
  const sanitized = sanitizeOutput(textWithControl);

  assert.strictEqual(sanitized, "Line 1\nLine 2\tTabbed\r\nLine 3");
});
