import readline from "node:readline";
import fs from "node:fs";
import path from "node:path";
import { ApiClient, resolveModel } from "../lib/api/client.js";
import { LocalAssistant } from "../lib/local/assistant.js";
import { resolveApiKey } from "../lib/auth/tokens.js";
import { theme } from "../lib/ui/theme.js";
import { printModelCatalog, printWelcomeHeader } from "../lib/ui/header.js";
import { renderMarkdown } from "../lib/ui/markdown.js";
import { redactSecrets } from "../lib/security/redactor.js";
import { ChatMessage, CLIConfig } from "../types/index.js";

export async function startInteractiveChat(config: CLIConfig, initialModel?: string): Promise<void> {
  let activeModelName = initialModel || config.model;
  let activeLangMode: "auto" | "id" | "en" = config.lang || "auto";
  let activeSystemPrompt = config.systemPrompt || "You are Knowly AI. Automatically detect the language of the user's input (Bahasa Indonesia or English) and always respond in the exact same language.";
  const { key } = resolveApiKey();

  const messages: ChatMessage[] = [
    { role: "system", content: activeSystemPrompt },
  ];

  const modelInfo = resolveModel(activeModelName).info;

  // Print rich welcome banner
  printWelcomeHeader({
    version: "1.0.0",
    activeModel: modelInfo,
    cwd: process.cwd(),
  });

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: `${theme.cyan("knowly")} ${theme.dim("❯")} `,
  });

  let currentAbortController: AbortController | null = null;
  let ctrlCPressedOnce = false;

  const hr = () => console.log(theme.dim("─".repeat(Math.min(process.stdout.columns || 64, 72))));

  rl.prompt();

  rl.on("line", async (line) => {
    ctrlCPressedOnce = false;
    const input = line.trim();

    if (!input) {
      rl.prompt();
      return;
    }

    // Slash commands
    if (input.startsWith("/")) {
      const [cmd, ...args] = input.split(" ");
      const arg = args.join(" ").trim();

      switch (cmd.toLowerCase()) {
        case "/exit":
        case "/quit":
        case "/q":
          console.log(`\n${theme.yellow("Sampai jumpa! Sesi Knowly AI selesai.")}\n`);
          process.exit(0);
          break;

        case "/clear":
          messages.length = 1; // Keep only system prompt
          console.log(theme.success("Riwayat percakapan sesi telah dibersihkan."));
          break;

        case "/help":
          console.log(`\n${theme.bold(theme.brand("=== Perintah Slash Interaktif ==="))}`);
          console.log(`  ${theme.yellow("/help")}            : Tampilkan bantuan ini`);
          console.log(`  ${theme.yellow("/model [nama]")}    : Lihat atau ganti model (Q-Jel, GP, Knowly 2.5, MiniLM)`);
          console.log(`  ${theme.yellow("/local")}           : Konfirmasi status mode respons lokal (offline)`);
          console.log(`  ${theme.yellow("/lang [id/en/auto]")}: Ganti bahasa respons AI (Bilingual: ID / EN / Otomatis)`);
          console.log(`  ${theme.yellow("/clear")}           : Bersihkan riwayat sesi ini`);
          console.log(`  ${theme.yellow("/system [teks]")}   : Ubah instruksi sistem AI`);
          console.log(`  ${theme.yellow("/save [nama.md]")}  : Simpan transkrip ke berkas Markdown`);
          console.log(`  ${theme.yellow("/stats")}           : Lihat statistik pesan & karakter`);
          console.log(`  ${theme.yellow("/exit")}            : Keluar dari sesi interaktif\n`);
          break;

        case "/local":
          console.log(theme.success("Mode Lokal aktif: Knowly AI merespons secara lokal mandiri tanpa ketergantungan internet."));
          break;

        case "/model":
          if (arg) {
            const resolved = resolveModel(arg);
            activeModelName = resolved.info.name;
            console.log(theme.success(`Model aktif diubah menjadi: ${theme.modelName(resolved.info.name)} (${resolved.info.shortName})`));
          } else {
            printModelCatalog(activeModelName);
          }
          break;

        case "/lang": {
          const l = arg.toLowerCase();
          if (l === "en" || l === "english") {
            activeLangMode = "en";
            activeSystemPrompt = "You are Knowly AI. Always respond in clear, professional English.";
            messages[0].content = activeSystemPrompt;
            console.log(theme.success("Response language locked to: English (EN). All subsequent responses will be in English."));
          } else if (l === "id" || l === "indonesia" || l === "indo") {
            activeLangMode = "id";
            activeSystemPrompt = "You are Knowly AI. Always respond in fluent and natural Bahasa Indonesia.";
            messages[0].content = activeSystemPrompt;
            console.log(theme.success("Bahasa respons dikunci ke: Bahasa Indonesia (ID). Semua jawaban berikutnya menggunakan Bahasa Indonesia."));
          } else if (l === "auto" || l === "otomatis") {
            activeLangMode = "auto";
            activeSystemPrompt = "You are Knowly AI. Automatically detect the language of the user's input (Bahasa Indonesia or English) and always respond in the exact same language.";
            messages[0].content = activeSystemPrompt;
            console.log(theme.success("Mode Bahasa diatur ke: Otomatis (Auto-detect). Knowly AI akan otomatis menyesuaikan bahasa pertanyaan Anda (ID/EN)."));
          } else {
            console.log(theme.info(`Mode bahasa aktif: ${activeLangMode.toUpperCase()}. Gunakan: /lang auto (otomatis), /lang id (Bahasa Indonesia), atau /lang en (English)`));
          }
          break;
        }

        case "/system":
          if (arg) {
            activeSystemPrompt = arg;
            messages[0].content = activeSystemPrompt;
            console.log(theme.success("System prompt berhasil diperbarui."));
          } else {
            console.log(`\n${theme.bold("System Prompt Aktif:")}\n${theme.dim(activeSystemPrompt)}\n`);
          }
          break;

        case "/save": {
          const fileName = arg || `knowly_chat_${Date.now()}.md`;
          const savePath = path.resolve(process.cwd(), fileName);
          try {
            let mdText = `# Sesi Percakapan Knowly AI\n\n- **Waktu:** ${new Date().toISOString()}\n- **Model:** ${activeModelName}\n\n---\n\n`;
            for (const m of messages) {
              if (m.role === "system") continue;
              const speaker = m.role === "user" ? "Kamu" : "Knowly AI";
              mdText += `### **${speaker}:**\n\n${m.content}\n\n`;
            }
            fs.writeFileSync(savePath, mdText, "utf-8");
            console.log(theme.success(`Percakapan berhasil disimpan ke: ${theme.bold(savePath)}`));
          } catch (saveErr) {
            console.error(theme.error(`Gagal menyimpan berkas: ${saveErr}`));
          }
          break;
        }

        case "/stats": {
          const userMsgs = messages.filter((m) => m.role === "user").length;
          const aiMsgs = messages.filter((m) => m.role === "assistant").length;
          const totalChars = messages.reduce((acc, m) => acc + m.content.length, 0);
          console.log(`\n${theme.bold(theme.brand("=== Statistik Sesi ==="))}`);
          console.log(`  • Pesan Pengguna : ${theme.bold(String(userMsgs))}`);
          console.log(`  • Pesan AI       : ${theme.bold(String(aiMsgs))}`);
          console.log(`  • Total Karakter : ${theme.bold(String(totalChars))}`);
          console.log(`  • Model Aktif    : ${theme.modelName(activeModelName)}\n`);
          break;
        }

        default:
          console.log(theme.warning(`Perintah '${cmd}' tidak dikenali. Ketik /help untuk daftar perintah.`));
          break;
      }

      rl.prompt();
      return;
    }

    // Process user prompt
    messages.push({ role: "user", content: input });
    currentAbortController = new AbortController();

    // Determine language for this turn
    let turnLang: "id" | "en";
    if (activeLangMode === "en") {
      turnLang = "en";
      messages[0].content = "You are Knowly AI. IMPORTANT: You MUST write your entire response strictly in clear, professional English, regardless of the prompt language.";
    } else if (activeLangMode === "id") {
      turnLang = "id";
      messages[0].content = "You are Knowly AI. PENTING: Kamu HARUS menulis seluruh responsmu secara ketat dalam Bahasa Indonesia yang fasih dan alami, apapun bahasa pertanyaannya.";
    } else {
      // Auto-detect language dynamically from input
      const isEnglish = LocalAssistant.detectEnglish(input, messages);
      turnLang = isEnglish ? "en" : "id";
      messages[0].content = isEnglish
        ? "You are Knowly AI. IMPORTANT: You MUST write your entire response strictly in clear, professional English."
        : "You are Knowly AI. PENTING: Kamu HARUS menulis seluruh responsmu secara ketat dalam Bahasa Indonesia yang fasih dan alami.";
    }

    console.log(`\n${theme.bold(theme.green("Knowly AI:"))}`);
    let fullReply = "";

    try {
      const client = new ApiClient({
        baseUrl: config.baseUrl,
        apiKey: key,
        model: activeModelName,
        temperature: config.temperature,
        timeoutMs: config.timeout,
        lang: turnLang,
      });

      if (config.stream) {
        for await (const token of client.streamChat(messages, currentAbortController.signal)) {
          process.stdout.write(token);
          fullReply += token;
        }
        process.stdout.write("\n\n");
      } else {
        fullReply = await client.completeChat(messages, currentAbortController.signal);
        console.log(`${renderMarkdown(fullReply)}\n`);
      }

      messages.push({ role: "assistant", content: fullReply });
    } catch (err: unknown) {
      if (currentAbortController.signal.aborted) {
        console.log(`\n${theme.yellow("[Generasi dibatalkan oleh pengguna]")}\n`);
      } else {
        const rawMsg = err instanceof Error ? err.message : String(err);
        console.error(theme.error(redactSecrets(rawMsg)));
      }
      // Remove failed user turn
      if (messages[messages.length - 1].role === "user") {
        messages.pop();
      }
    } finally {
      currentAbortController = null;
      hr();
      rl.prompt();
    }
  });

  rl.on("SIGINT", () => {
    if (currentAbortController) {
      // Abort ongoing generation
      currentAbortController.abort();
    } else if (!ctrlCPressedOnce) {
      ctrlCPressedOnce = true;
      console.log(`\n${theme.yellow("Tekan Ctrl+C lagi atau ketik /exit untuk keluar.")}`);
      rl.prompt();
    } else {
      console.log(`\n${theme.yellow("Keluar dari Knowly AI.")}\n`);
      process.exit(0);
    }
  });
}
