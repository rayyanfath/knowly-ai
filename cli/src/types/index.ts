import { z } from "zod";

export interface ModelInfo {
  name: string;
  shortName: string;
  routerId: string;
  desc: string;
  aliases: string[];
}

export const KNOWN_MODELS: ModelInfo[] = [
  {
    name: "Knowly-4.3 Q-Jel",
    shortName: "Q-Jel",
    routerId: "cx/gpt-6-luna",
    desc: "Flagship serba bisa & cepat",
    aliases: ["q-jel", "qjel", "knowly-4.3", "knowly-4.3 q-jel", "gpt-6-luna", "1"],
  },
  {
    name: "Knowly-3.1 GP",
    shortName: "GP",
    routerId: "cx/gpt-5.6-terra",
    desc: "Penalaran analitis mendalam",
    aliases: ["gp", "knowly-3.1", "knowly-3.1 gp", "gpt-5.6", "2"],
  },
  {
    name: "Knowly 2.5",
    shortName: "Knowly 2.5",
    routerId: "cx/gpt-5.6-luna",
    desc: "Sintesis konteks & teks panjang",
    aliases: ["knowly 2.5", "knowly-2.5", "claude-3.5", "claude", "3"],
  },
  {
    name: "Knowly MiniLM",
    shortName: "MiniLM",
    routerId: "ag/gemini-3.8-flash-low",
    desc: "Model lokal berkecepatan tinggi",
    aliases: ["minilm", "local-minilm", "knowly minilm", "fast", "4"],
  },
];

export const DEFAULT_MODEL_NAME = "Knowly-4.3 Q-Jel";
export const DEFAULT_BASE_URL = "http://127.0.0.1:20128/v1";
export const DEFAULT_BACKEND_URL = "http://localhost:8000";
export const DEFAULT_ROUTER_API_KEY = "sk-6c73303e4816cc31-7mt93u-9ca827ed";

export const ConfigSchema = z.object({
  apiKey: z.string().optional(),
  baseUrl: z.string().url().default(DEFAULT_BASE_URL),
  model: z.string().default(DEFAULT_MODEL_NAME),
  backendUrl: z.string().url().default(DEFAULT_BACKEND_URL),
  systemPrompt: z.string().default(
    "You are Knowly AI, an expert software engineer and helpful coding assistant. " +
    "Provide accurate, concise, and clean answers. Write modular, well-explained code with proper error handling."
  ),
  temperature: z.number().min(0).max(2).default(0.2),
  stream: z.boolean().default(true),
  timeout: z.number().default(60000),
  lang: z.enum(["auto", "id", "en"]).default("auto"),
});

export type CLIConfig = z.infer<typeof ConfigSchema>;

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface StoredCredentials {
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: number;
  email?: string;
  scope?: string;
  apiKey?: string;
}

export interface DeviceCodeResponse {
  device_code: string;
  user_code: string;
  verification_uri: string;
  verification_uri_complete?: string;
  expires_in: number;
  interval: number;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
  scope?: string;
}
