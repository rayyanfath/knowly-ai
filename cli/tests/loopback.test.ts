import test from "node:test";
import assert from "node:assert";
import { createLoopbackServer } from "../src/lib/auth/loopback.js";

test("Loopback server accepts valid callback and rejects CSRF state mismatch", async () => {
  const expectedState = "valid_state_1234567890abcdef";
  const server = await createLoopbackServer(expectedState, 10000);

  assert.ok(server.port > 0);
  assert.ok(server.redirectUri.startsWith("http://127.0.0.1:"));

  const callbackPromise = server.waitForCallback().catch((err) => err);

  // Send request with mismatched state (simulating CSRF attack)
  const badRes = await fetch(`${server.redirectUri}?code=fake_code&state=wrong_state`);
  assert.strictEqual(badRes.status, 400);
  const badHtml = await badRes.text();
  assert.match(badHtml, /CSRF/);

  const err = await callbackPromise;
  assert.ok(err instanceof Error);
  assert.match(err.message, /CSRF/);

  server.close();
});

test("Loopback server receives single successful callback and closes", async () => {
  const expectedState = "another_valid_state_test_token";
  const server = await createLoopbackServer(expectedState, 10000);

  const callbackPromise = server.waitForCallback();

  // Send valid callback
  const res = await fetch(`${server.redirectUri}?code=auth_code_98765&state=${expectedState}`);
  assert.strictEqual(res.status, 200);

  const result = await callbackPromise;
  assert.strictEqual(result.code, "auth_code_98765");
  assert.strictEqual(result.state, expectedState);

  server.close();
});
