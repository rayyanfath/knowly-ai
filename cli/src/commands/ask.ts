import { ApiClient, resolveModel } from "../lib/api/client.js";
import { LocalAssistant } from "../lib/local/assistant.js";
import { readSafeFile } from "../lib/security/files.js";
import { resolveApiKey } from "../lib/auth/tokens.js";
import { theme } from "../lib/ui/theme.js";
import { renderMarkdown } from "../lib/ui/markdown.js";
import { redactSecrets } from "../lib/security/redactor.js";
import { ChatMessage, CLIConfig } from "../types/index.js";

export interface AskCommandOptions {
  model?: string;
  system?: string;
  temperature?: string;
  noStream?: boolean;
  json?: boolean;
  file?: string[];
  lang?: "id" | "en" | "auto";
  debug?: boolean;
}

export async function handleAskCommand(
  prompt: string,
  config: CLIConfig,
  options: AskCommandOptions
): Promise<void> {
  const abortController = new AbortController();

  const onSigInt = () => {
    abortController.abort();
    console.log(`\n${theme.yellow("[Permintaan dibatalkan oleh pengguna]")}`);
    process.exit(130);
  };
  process.on("SIGINT", onSigInt);

  try {
    const { key } = resolveApiKey();
    const activeModelName = options.model || config.model;
    const temp = options.temperature ? parseFloat(options.temperature) : config.temperature;

    // Attach file contents safely
    let combinedPrompt = prompt;
    if (options.file && options.file.length > 0) {
      for (const fp of options.file) {
        try {
          const fileRes = readSafeFile(fp);
          combinedPrompt += `\n\n--- Isi Berkas: ${fileRes.fileName} ---\n\`\`\`\n${fileRes.content}\n\`\`\`\n`;
        } catch (fileErr: unknown) {
          console.error(theme.error(fileErr instanceof Error ? fileErr.message : String(fileErr)));
          process.exit(1);
        }
      }
    }

    const requestedLang = options.lang || config.lang || "auto";
    let activeLang: "id" | "en";
    if (requestedLang === "en") {
      activeLang = "en";
    } else if (requestedLang === "id") {
      activeLang = "id";
    } else {
      // Auto-detect language directly from prompt
      activeLang = LocalAssistant.detectEnglish(combinedPrompt, []) ? "en" : "id";
    }

    let sysPrompt = options.system || config.systemPrompt;
    if (activeLang === "en") {
      sysPrompt += "\nIMPORTANT: You MUST write your entire response strictly in clear, professional English, regardless of the prompt language.";
    } else {
      sysPrompt += "\nPENTING: Kamu HARUS menulis seluruh responsmu secara ketat dalam Bahasa Indonesia yang fasih dan alami, apapun bahasa pertanyaannya.";
    }

    const messages: ChatMessage[] = [
      { role: "system", content: sysPrompt },
      { role: "user", content: combinedPrompt },
    ];

    const client = new ApiClient({
      baseUrl: config.baseUrl,
      apiKey: key,
      model: activeModelName,
      temperature: temp,
      timeoutMs: config.timeout,
      lang: activeLang,
    });

    const isStreaming = !options.noStream && !options.json && Boolean(process.stdout.isTTY);

    if (options.json) {
      const fullReply = await client.completeChat(messages, abortController.signal);
      const out = {
        model: resolveModel(activeModelName).info.name,
        routerId: resolveModel(activeModelName).routerId,
        prompt: combinedPrompt,
        response: fullReply,
      };
      console.log(JSON.stringify(out, null, 2));
    } else if (isStreaming) {
      for await (const token of client.streamChat(messages, abortController.signal)) {
        process.stdout.write(token);
      }
      process.stdout.write("\n");
    } else {
      const fullReply = await client.completeChat(messages, abortController.signal);
      console.log(renderMarkdown(fullReply));
    }
    process.exit(0);
  } catch (err: unknown) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    const cleanMsg = redactSecrets(rawMsg);
    console.error(theme.error(cleanMsg));

    if (options.debug && err instanceof Error && err.stack) {
      console.error(theme.dim(redactSecrets(err.stack)));
    }
    process.exit(1);
  } finally {
    process.off("SIGINT", onSigInt);
  }
}
