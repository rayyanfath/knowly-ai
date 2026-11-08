import { sanitizeOutput } from "../security/sanitize.js";

/**
 * Parses raw SSE text lines and extracts LLM response delta content.
 */
export function parseSseLine(line: string): string | null {
  const trimmed = line.trim();
  if (!trimmed || !trimmed.startsWith("data: ")) {
    return null;
  }

  const dataStr = trimmed.slice(6).trim();
  if (dataStr === "[DONE]") {
    return null;
  }

  try {
    const chunk = JSON.parse(dataStr);
    const content = chunk.choices?.[0]?.delta?.content;
    if (typeof content === "string" && content.length > 0) {
      return sanitizeOutput(content);
    }
  } catch {
    // Malformed JSON chunk ignored
  }

  return null;
}

/**
 * Consumes an SSE stream from a ReadableStream and yields sanitized text tokens.
 */
export async function* consumeSseStream(stream: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = stream.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const token = parseSseLine(line);
        if (token) {
          yield token;
        }
      }
    }

    if (buffer.trim()) {
      const token = parseSseLine(buffer);
      if (token) yield token;
    }
  } finally {
    reader.releaseLock();
  }
}
