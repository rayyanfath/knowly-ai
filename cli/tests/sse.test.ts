import test from "node:test";
import assert from "node:assert";
import { parseSseLine } from "../src/lib/api/sse.js";

test("parseSseLine extracts delta text and ignores done or invalid lines", () => {
  const line = 'data: {"choices":[{"delta":{"content":"Halo dari Knowly!"}}]}';
  assert.strictEqual(parseSseLine(line), "Halo dari Knowly!");

  const doneLine = "data: [DONE]";
  assert.strictEqual(parseSseLine(doneLine), null);

  const emptyLine = "";
  assert.strictEqual(parseSseLine(emptyLine), null);

  const pingLine = ": ping";
  assert.strictEqual(parseSseLine(pingLine), null);
});
