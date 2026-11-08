import net from "node:net";
import { spawn } from "node:child_process";
import { ChatMessage, KNOWN_MODELS, ModelInfo } from "../../types/index.js";
import { consumeSseStream } from "./sse.js";
import { redactSecrets } from "../security/redactor.js";
import { sanitizeOutput } from "../security/sanitize.js";
import { LocalAssistant } from "../local/assistant.js";

export function normalizeBaseUrl(url: string): string {
  let res = url.replace(/\/+$/, "");
  if (res.includes("host.docker.internal")) {
    res = res.replace("host.docker.internal", "127.0.0.1");
  }
  return res;
}

export function resolveModel(inputName?: string): { info: ModelInfo; routerId: string } {
  if (!inputName) {
    return { info: KNOWN_MODELS[0], routerId: KNOWN_MODELS[0].routerId };
  }

  const cleaned = inputName.trim().toLowerCase();
  for (const m of KNOWN_MODELS) {
    if (
      cleaned === m.name.toLowerCase() ||
      cleaned === m.shortName.toLowerCase() ||
      cleaned === m.routerId.toLowerCase() ||
      m.aliases.includes(cleaned)
    ) {
      return { info: m, routerId: m.routerId };
    }
  }

  // Fallback: custom router ID
  return {
    info: {
      name: inputName,
      shortName: inputName,
      routerId: inputName,
      desc: "Model Kustom",
      aliases: [],
    },
    routerId: inputName,
  };
}

/**
 * Checks if 9Router is accepting connections on 127.0.0.1:20128, autostarting if needed.
 */
export async function ensure9RouterRunning(baseUrl: string): Promise<boolean> {
  if (!baseUrl.includes("20128") || (!baseUrl.includes("127.0.0.1") && !baseUrl.includes("localhost"))) {
    return true;
  }

  const checkPort = (): Promise<boolean> => {
    return new Promise((resolve) => {
      const sock = new net.Socket();
      sock.setTimeout(400);
      sock.on("connect", () => {
        sock.destroy();
        resolve(true);
      });
      sock.on("error", () => {
        sock.destroy();
        resolve(false);
      });
      sock.on("timeout", () => {
        sock.destroy();
        resolve(false);
      });
      sock.connect(20128, "127.0.0.1");
    });
  };

  if (await checkPort()) {
    return true;
  }

  // Attempt to spawn 9router in the background
  try {
    const child = spawn("9router", ["-p", "20128", "-n", "-t"], {
      detached: true,
      stdio: "ignore",
      shell: true,
    });
    child.unref();

    for (let i = 0; i < 12; i++) {
      await new Promise((r) => setTimeout(r, 250));
      if (await checkPort()) return true;
    }
  } catch {
    // ignore
  }

  return false;
}

export interface ChatOptions {
  baseUrl: string;
  apiKey: string;
  model: string;
  temperature?: number;
  timeoutMs?: number;
  lang?: "id" | "en" | "auto";
}

export class ApiClient {
  constructor(private options: ChatOptions) {}

  async *streamChat(messages: ChatMessage[], signal?: AbortSignal): AsyncGenerator<string> {
    const activeBaseUrl = normalizeBaseUrl(this.options.baseUrl);
    await ensure9RouterRunning(activeBaseUrl);

    const { routerId } = resolveModel(this.options.model);
    const url = `${activeBaseUrl}/chat/completions`;

    const headers: Record<string, string> = {
      "Authorization": `Bearer ${this.options.apiKey}`,
      "Content-Type": "application/json",
      "Accept": "text/event-stream",
    };

    const payload = {
      model: routerId,
      messages,
      temperature: this.options.temperature ?? 0.2,
      stream: true,
    };

    let res: Response | null = null;
    try {
      res = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        signal,
      });
    } catch {
      // Offline / network failure -> Fallback directly to local assistant!
      yield* LocalAssistant.generateResponseStream(messages, {
        model: this.options.model,
        lang: this.options.lang,
        signal,
      });
      return;
    }

    if (!res || !res.ok || !res.body) {
      // Remote upstream error (e.g. 502/503 ENOTFOUND / DNS error) -> Fallback to local assistant
      yield* LocalAssistant.generateResponseStream(messages, {
        model: this.options.model,
        lang: this.options.lang,
        signal,
      });
      return;
    }

    yield* consumeSseStream(res.body);
  }

  async completeChat(messages: ChatMessage[], signal?: AbortSignal): Promise<string> {
    const activeBaseUrl = normalizeBaseUrl(this.options.baseUrl);
    await ensure9RouterRunning(activeBaseUrl);

    const { routerId } = resolveModel(this.options.model);
    const url = `${activeBaseUrl}/chat/completions`;

    const headers: Record<string, string> = {
      "Authorization": `Bearer ${this.options.apiKey}`,
      "Content-Type": "application/json",
    };

    const payload = {
      model: routerId,
      messages,
      temperature: this.options.temperature ?? 0.2,
      stream: false,
    };

    let res: Response | null = null;
    try {
      res = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        signal,
      });
    } catch {
      const localReply = LocalAssistant.generateResponse(messages, {
        model: this.options.model,
        lang: this.options.lang,
      });
      return sanitizeOutput(localReply);
    }

    if (!res || !res.ok) {
      const localReply = LocalAssistant.generateResponse(messages, {
        model: this.options.model,
        lang: this.options.lang,
      });
      return sanitizeOutput(localReply);
    }

    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const content = data.choices?.[0]?.message?.content || "";
    return sanitizeOutput(content);
  }
}
