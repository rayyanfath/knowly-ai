import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { resolveModel } from "../lib/api/client.js";
import { theme } from "../lib/ui/theme.js";
import { CLIConfig, ConfigSchema } from "../types/index.js";

const CONFIG_FILE = path.join(os.homedir(), ".knowly", "config.json");

export function loadConfigFile(): Partial<CLIConfig> {
  if (!fs.existsSync(CONFIG_FILE)) return {};
  try {
    const raw = fs.readFileSync(CONFIG_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export function saveConfigFile(updates: Partial<CLIConfig>): void {
  const current = loadConfigFile();
  const merged = { ...current, ...updates };
  const dir = path.dirname(CONFIG_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(merged, null, 2), { mode: 0o600 });
}

export function handleConfigCommand(action?: string, key?: string, val?: string, config?: CLIConfig): void {
  if (!action || action === "show" || action === "get") {
    const resolved = resolveModel(config?.model);
    console.log(`\n${theme.bold(theme.brand("=== Konfigurasi Knowly AI CLI ==="))}`);
    console.log(`  • Model Aktif   : ${theme.modelName(resolved.info.name)} (${resolved.info.shortName})`);
    console.log(`  • Base URL LLM  : ${theme.dim(config?.baseUrl || "default")}`);
    console.log(`  • Backend URL   : ${theme.dim(config?.backendUrl || "default")}`);
    const langDisplay =
      config?.lang === "en"
        ? "English (EN)"
        : config?.lang === "id"
        ? "Bahasa Indonesia (ID)"
        : "Otomatis (Auto-detect ID/EN)";
    console.log(`  • Bahasa Respons: ${theme.bold(langDisplay)}`);
    console.log(`  • Streaming     : ${theme.bold(config?.stream ? "Aktif" : "Non-aktif")}\n`);
    return;
  }

  if (action === "set") {
    if (!key || !val) {
      console.error(theme.error("Format salah. Gunakan: knowly config set <key> <value>"));
      process.exit(1);
    }

    const updates: Partial<CLIConfig> = {};
    if (key === "model") {
      updates.model = resolveModel(val).info.name;
    } else if (key === "base_url" || key === "baseUrl") {
      updates.baseUrl = val;
    } else if (key === "backend_url" || key === "backendUrl") {
      updates.backendUrl = val;
    } else if (key === "lang") {
      const lv = val.toLowerCase();
      if (lv === "id" || lv === "en" || lv === "auto") {
        updates.lang = lv as "id" | "en" | "auto";
      } else {
        console.error(theme.error("Bahasa hanya mendukung 'auto', 'id', atau 'en'."));
        process.exit(1);
      }
    } else if (key === "stream") {
      updates.stream = val.toLowerCase() === "true" || val === "1";
    } else {
      console.error(theme.error(`Kunci '${key}' tidak dikenal. Pilihan: model, base_url, backend_url, lang, stream.`));
      process.exit(1);
    }

    saveConfigFile(updates);
    console.log(theme.success(`Konfigurasi '${key}' berhasil diperbarui.`));
  }
}
