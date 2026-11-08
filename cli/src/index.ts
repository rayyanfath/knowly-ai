#!/usr/bin/env node
import { Command } from "commander";
import dotenv from "dotenv";
import fs from "node:fs";
import path from "node:path";
import { handleAskCommand } from "./commands/ask.js";
import { startInteractiveChat } from "./commands/chat.js";
import { handleLoginCommand, handleLogoutCommand, handleWhoamiCommand } from "./commands/auth.js";
import { handleConfigCommand, loadConfigFile } from "./commands/config.js";
import { ConfigSchema, CLIConfig } from "./types/index.js";
import { theme } from "./lib/ui/theme.js";

// Load project .env files if present (without overwriting process.env)
dotenv.config();
dotenv.config({ path: path.join(process.cwd(), "backend", ".env") });

const fileConfig = loadConfigFile();
const mergedConfig: CLIConfig = ConfigSchema.parse({
  ...fileConfig,
  baseUrl: process.env.KNOWLY_BASE_URL || process.env.LLM_BASE_URL || fileConfig.baseUrl,
  backendUrl: process.env.KNOWLY_BACKEND_URL || fileConfig.backendUrl,
  model: process.env.KNOWLY_MODEL || fileConfig.model,
});

/**
 * Checks if stdin has piped data available without blocking.
 */
async function readStdinIfPiped(): Promise<string | null> {
  if (process.stdin.isTTY) {
    return null;
  }

  return new Promise((resolve) => {
    let content = "";
    process.stdin.setEncoding("utf-8");

    const cleanup = () => {
      process.stdin.removeAllListeners("data");
      process.stdin.removeAllListeners("end");
      process.stdin.removeAllListeners("error");
      process.stdin.pause();
    };

    const timer = setTimeout(() => {
      cleanup();
      resolve(content.trim() || null);
    }, 100);

    process.stdin.on("data", (chunk) => {
      content += chunk;
    });

    process.stdin.on("end", () => {
      clearTimeout(timer);
      cleanup();
      resolve(content.trim() || null);
    });

    process.stdin.on("error", () => {
      clearTimeout(timer);
      cleanup();
      resolve(null);
    });
  });
}

const program = new Command();

program
  .name("knowly")
  .description("Knowly AI — Developer-first Terminal & Coding Assistant")
  .version("1.0.0", "-v, --version", "Tampilkan versi Knowly AI CLI")
  .helpOption("-h, --help", "Tampilkan panduan penggunaan")
  .argument("[prompt...]", "Pertanyaan atau instruksi coding")
  .option("-m, --model <name>", "Pilih model AI (Q-Jel, GP, Knowly 2.5, MiniLM atau 1-4)")
  .option("-s, --system <prompt>", "Instruksi sistem kustom")
  .option("-t, --temperature <number>", "Tingkat kreativitas (0.0 - 2.0)")
  .option("-f, --file <path>", "Lampirkan berkas lokal sebagai konteks prompt", (val, prev: string[]) => (prev ? [...prev, val] : [val]), [])
  .option("--lang <id|en|auto>", "Bahasa respons AI (id / en / auto)")
  .option("--no-stream", "Nonaktifkan streaming teks token per token")
  .option("--json", "Keluarkan respons dalam format JSON mentah")
  .option("--debug", "Tampilkan stack trace lengkap saat terjadi error")
  .action(async (promptParts: string[], options) => {
    const pipedData = await readStdinIfPiped();
    let prompt = promptParts.join(" ").trim();

    if (pipedData) {
      if (prompt) {
        prompt = `${prompt}\n\n--- Input dari Stdin / Pipe ---\n\`\`\`\n${pipedData}\n\`\`\``;
      } else {
        prompt = `Berikut adalah data dari terminal/pipe:\n\`\`\`\n${pipedData}\n\`\`\`\nTolong jelaskan dan analisis data ini.`;
      }
    }

    // If no prompt and no pipe -> Launch Interactive REPL!
    if (!prompt && (!options.file || options.file.length === 0)) {
      await startInteractiveChat(mergedConfig, options.model);
      return;
    }

    await handleAskCommand(prompt, mergedConfig, options);
  });

program
  .command("chat")
  .description("Mulai sesi obrolan interaktif bolak-balik (REPL)")
  .option("-m, --model <name>", "Pilih model AI aktif")
  .action(async (options) => {
    await startInteractiveChat(mergedConfig, options.model);
  });

program
  .command("login")
  .description("Masuk ke akun Knowly AI (OAuth 2.0 PKCE / Device Flow)")
  .option("--device", "Gunakan Device Authorization Grant (RFC 8628) untuk SSH/Container")
  .option("--api-key", "Masukkan API Key secara aman dari prompt terminal")
  .option("--client-id <id>", "OAuth Client ID kustom")
  .action(async (options) => {
    await handleLoginCommand(mergedConfig, options);
  });

program
  .command("logout")
  .description("Keluar dari akun, cabut token (RFC 7009), dan bersihkan data lokal")
  .action(async () => {
    await handleLogoutCommand(mergedConfig);
  });

program
  .command("whoami")
  .description("Lihat status otentikasi akun aktif")
  .action(() => {
    handleWhoamiCommand();
  });

program
  .command("config")
  .description("Lihat atau ubah konfigurasi CLI")
  .argument("[action]", "Aksi: show atau set")
  .argument("[key]", "Kunci konfigurasi (model, base_url, lang, stream)")
  .argument("[value]", "Nilai baru")
  .action((action, key, value) => {
    handleConfigCommand(action, key, value, mergedConfig);
  });

program.parse(process.argv);
