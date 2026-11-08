import test from "node:test";
import assert from "node:assert/strict";
import { LocalAssistant } from "../src/lib/local/assistant.js";

test("LocalAssistant detects English vs Indonesian correctly in auto mode", () => {
  const enPrompts = [
    "hello",
    "hi there",
    "write a python calculator",
    "how to use git rebase",
    "what is knowly ai?",
    "can you help me fix this error?",
    "create a fastapi endpoint",
  ];

  for (const p of enPrompts) {
    const isEn = LocalAssistant.detectEnglish(p, []);
    assert.strictEqual(isEn, true, `Expected '${p}' to be detected as English`);
  }

  const idPrompts = [
    "halo",
    "hallo",
    "selamat pagi",
    "buatkan kalkulator python",
    "bagaimana cara menggunakan git",
    "siapa kamu?",
    "bisa bantu saya periksa error ini?",
    "bikin api dengan fastapi",
  ];

  for (const p of idPrompts) {
    const isEn = LocalAssistant.detectEnglish(p, []);
    assert.strictEqual(isEn, false, `Expected '${p}' to be detected as Indonesian`);
  }
});

test("LocalAssistant honors forced language parameter", () => {
  // Forced English even if prompt is Indonesian
  const forceEn = LocalAssistant.detectEnglish("buatkan kalkulator python", [], "en");
  assert.strictEqual(forceEn, true);

  // Forced Indonesian even if prompt is English
  const forceId = LocalAssistant.detectEnglish("write a python calculator", [], "id");
  assert.strictEqual(forceId, false);
});

test("LocalAssistant generates bilingual responses offline", () => {
  const enReply = LocalAssistant.generateResponse([{ role: "user", content: "hello" }]);
  assert.ok(enReply.includes("Hello! I am **Knowly AI**"), "Should return English greeting");

  const idReply = LocalAssistant.generateResponse([{ role: "user", content: "halo" }]);
  assert.ok(idReply.includes("Halo! Saya **Knowly AI**"), "Should return Indonesian greeting");
});
