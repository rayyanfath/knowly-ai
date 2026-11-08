import test from "node:test";
import assert from "node:assert";
import { clearCredentials, loadCredentials, saveCredentials, withRefreshLock } from "../src/lib/auth/storage.js";

test("Credentials encryption and decryption roundtrip", () => {
  const sampleCreds = {
    accessToken: "test_access_token_12345",
    refreshToken: "test_refresh_token_67890",
    expiresAt: Date.now() + 3600000,
    email: "developer@knowly.ai",
    scope: "openid profile email",
  };

  saveCredentials(sampleCreds);
  const loaded = loadCredentials();

  assert.ok(loaded);
  assert.strictEqual(loaded.accessToken, sampleCreds.accessToken);
  assert.strictEqual(loaded.refreshToken, sampleCreds.refreshToken);
  assert.strictEqual(loaded.email, sampleCreds.email);

  // Clear credentials
  clearCredentials();
  const afterClear = loadCredentials();
  assert.strictEqual(afterClear, null);
});

test("withRefreshLock provides mutual exclusion", async () => {
  let counter = 0;

  const asyncJob = async () => {
    return withRefreshLock(async () => {
      const current = counter;
      await new Promise((r) => setTimeout(r, 20));
      counter = current + 1;
      return counter;
    });
  };

  await Promise.all([asyncJob(), asyncJob()]);
  assert.strictEqual(counter, 2);
});
