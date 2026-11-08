import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { checkSensitiveFile, isBinaryBuffer, readSafeFile } from "../src/lib/security/files.js";

test("isBinaryBuffer detects binary content vs text", () => {
  const textBuffer = Buffer.from("Hello world! This is a standard source code file.\nconst x = 10;");
  assert.strictEqual(isBinaryBuffer(textBuffer), false);

  const binaryBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
  assert.strictEqual(isBinaryBuffer(binaryBuffer), true);
});

test("checkSensitiveFile identifies credentials, keys, and environment files", () => {
  assert.strictEqual(checkSensitiveFile(".env").isSensitive, true);
  assert.strictEqual(checkSensitiveFile(".env.production").isSensitive, true);
  assert.strictEqual(checkSensitiveFile("id_rsa").isSensitive, true);
  assert.strictEqual(checkSensitiveFile("server.pem").isSensitive, true);
  assert.strictEqual(checkSensitiveFile("private.key").isSensitive, true);
  assert.strictEqual(checkSensitiveFile("credentials.json").isSensitive, true);

  assert.strictEqual(checkSensitiveFile("main.py").isSensitive, false);
  assert.strictEqual(checkSensitiveFile("index.ts").isSensitive, false);
});

test("readSafeFile reads valid text files and blocks sensitive files", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "knowly-test-"));
  const normalFile = path.join(tmpDir, "sample.txt");
  const envFile = path.join(tmpDir, ".env");

  fs.writeFileSync(normalFile, "print('hello from test')");
  fs.writeFileSync(envFile, "SECRET_KEY=12345");

  try {
    const res = readSafeFile(normalFile);
    assert.strictEqual(res.content, "print('hello from test')");
    assert.strictEqual(res.fileName, "sample.txt");

    // Must block sensitive files by default
    assert.throws(() => readSafeFile(envFile), /Peringatan Keamanan/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
