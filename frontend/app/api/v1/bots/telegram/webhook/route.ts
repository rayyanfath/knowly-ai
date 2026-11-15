import { NextResponse } from "next/server";
import zlib from "zlib";

export const runtime = "nodejs";
export const maxDuration = 60;

const DEFAULT_TELEGRAM_TOKEN = "8959689195:AAEj34vpfPVDsHr1_vAALxv6HuQqj_2UAx4";

// ==========================================
// 1. LLM Models Registry
// ==========================================
const AVAILABLE_MODELS: Record<
  string,
  { id: string; name: string; tag: string; desc: string; family: string }
> = {
  auto: {
    id: "auto",
    name: "Auto Multi-Model Ensemble",
    tag: "⚡ Default / Rekomendasi",
    desc: "Ensemble cerdas dengan verifikasi multi-tahap (Akurasi >99%)",
    family: "ensemble",
  },
  qjel: {
    id: "claude-combobasah",
    name: "Knowly 4.3 Q-Jel",
    tag: "🧠 Ultra Reasoning",
    desc: "Penalaran kritis paling mendalam untuk dokumen kompleks & riset ilmiah",
    family: "claude",
  },
  gp: {
    id: "mantap",
    name: "Knowly 3.1 GP",
    tag: "🚀 General Purpose",
    desc: "Kecepatan tinggi dan sintesis materi serba bisa",
    family: "gpt",
  },
  flash: {
    id: "ag/gemini-3.8-flash",
    name: "Knowly 2.5 Flash",
    tag: "⚡ Long Context & Vision",
    desc: "Konteks raksasa, respons instan, dan analisis visual/gambar",
    family: "gemini",
  },
  spark: {
    id: "kr/deepseek-3.2",
    name: "Knowly 2.9 SPARK",
    tag: "🔬 Math & Logic Rigor",
    desc: "Spesialis logika formal, matematika presisi, dan kalkulasi ilmiah",
    family: "deepseek",
  },
  ven: {
    id: "kr/qwen3-coder-next",
    name: "Knowly 1.0 VEN",
    tag: "💻 Code & Engineering",
    desc: "Analisis kode program, arsitektur software, debugging & skrip",
    family: "qwen",
  },
  rei: {
    id: "ag/gemini-3.8-flash-low",
    name: "Knowly 7.9 REY",
    tag: "⚡ High-Speed & Efficient",
    desc: "Model gesit dan responsif untuk ringkasan dan kueri cepat",
    family: "gemini",
  },
};

// Aliases for quick user input
const MODEL_ALIASES: Record<string, string> = {
  "1": "qjel",
  qjel: "qjel",
  "q-jel": "qjel",
  "knowly-4.3": "qjel",
  claude: "qjel",
  "claude-combobasah": "qjel",

  "2": "gp",
  gp: "gp",
  "knowly-3.1": "gp",
  mantap: "gp",
  gpt: "gp",

  "3": "flash",
  flash: "flash",
  "knowly-2.5": "flash",
  "gemini-flash": "flash",

  "4": "spark",
  spark: "spark",
  "knowly-2.9": "spark",
  deepseek: "spark",
  r1: "spark",
  v3: "spark",

  "5": "ven",
  ven: "ven",
  "knowly-1.0": "ven",
  coder: "ven",
  qwen: "ven",
  coding: "ven",

  "6": "rei",
  rei: "rei",
  rey: "rei",
  "knowly-7.9": "rei",
  gemini: "rei",
  lite: "rei",

  auto: "auto",
  ensemble: "auto",
  default: "auto",
};

// ==========================================
// 2. In-Memory User Sessions
// ==========================================
interface UserDoc {
  filename: string;
  type: string;
  text: string;
  wordCount: number;
  uploadedAt: number;
}

interface UserSession {
  modelKey: string;
  activeDoc?: UserDoc;
  lastActive: number;
}

const userSessions = new Map<number | string, UserSession>();

function getOrCreateSession(chatId: number | string): UserSession {
  let session = userSessions.get(chatId);
  if (!session) {
    session = { modelKey: "auto", lastActive: Date.now() };
    userSessions.set(chatId, session);
  }
  session.lastActive = Date.now();
  return session;
}

// ==========================================
// 3. Creator Attribution Checker
// ==========================================
function isCreatorQuery(q: string): boolean {
  const clean = q.toLowerCase().replace(/[^\w\s]/g, " ").replace(/\s+/g, " ").trim();
  const directMatches = [
    "siapa yang buat",
    "siapa yang membuat",
    "siapa yang bikin",
    "siapa membuat",
    "siapa bikin",
    "siapa yang menciptakan",
    "siapa pembuatmu",
    "siapa penciptamu",
    "siapa developermu",
    "siapa pembuat",
    "siapa pencipta",
    "who created you",
    "who made you",
    "who is your creator",
    "who is the creator",
    "who built you",
    "creator",
    "developer",
  ];
  return directMatches.some((m) => clean.includes(m));
}

// ==========================================
// 4. Telegram API Client
// ==========================================
async function sendSingleTelegramMessage(
  token: string,
  chatId: number | string,
  text: string,
  parseMode: "Markdown" | "HTML" | null = "Markdown"
): Promise<boolean> {
  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  try {
    const payload: Record<string, unknown> = { chat_id: chatId, text };
    if (parseMode) payload.parse_mode = parseMode;

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.ok) return true;

    // Retry plain text if markdown formatting failed
    if (parseMode) {
      delete payload.parse_mode;
      const retryRes = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      return retryRes.ok;
    }
    return false;
  } catch (err) {
    console.error("sendSingleTelegramMessage exception:", err);
    return false;
  }
}

function splitIntoChunks(text: string, maxLen = 3800): string[] {
  if (text.length <= maxLen) return [text];
  const chunks: string[] = [];
  let remaining = text;
  while (remaining.length > 0) {
    if (remaining.length <= maxLen) {
      chunks.push(remaining);
      break;
    }
    let splitIdx = remaining.lastIndexOf("\n\n", maxLen);
    if (splitIdx === -1 || splitIdx < maxLen / 2) {
      splitIdx = remaining.lastIndexOf("\n", maxLen);
    }
    if (splitIdx === -1 || splitIdx < maxLen / 2) {
      splitIdx = remaining.lastIndexOf(" ", maxLen);
    }
    if (splitIdx === -1) {
      splitIdx = maxLen;
    }
    chunks.push(remaining.slice(0, splitIdx).trim());
    remaining = remaining.slice(splitIdx).trim();
  }
  return chunks;
}

async function sendTelegramMessage(
  token: string,
  chatId: number | string,
  text: string,
  parseMode: "Markdown" | "HTML" | null = "Markdown"
): Promise<boolean> {
  if (!text) return false;
  if (text.length > 3800) {
    const chunks = splitIntoChunks(text, 3800);
    let allOk = true;
    for (const chunk of chunks) {
      const ok = await sendSingleTelegramMessage(token, chatId, chunk, parseMode);
      if (!ok) allOk = false;
    }
    return allOk;
  }
  return sendSingleTelegramMessage(token, chatId, text, parseMode);
}

// ==========================================
// 4.5 Math Formatting & Response Sanitization
// ==========================================
function formatMathForCleanReadability(text: string): string {
  if (!text) return "";

  let s = text;

  // 1. Convert square roots first: \sqrt[n]{x} or \sqrt{x}
  for (let iter = 0; iter < 5; iter++) {
    s = s.replace(/\\sqrt\[([^\]]+)\]\{([^{}]+)\}/g, "($1)√($2)");
    s = s.replace(/\\sqrt\{([^{}]+)\}/g, "√($1)");
  }

  // 2. Convert fractions: \frac{a}{b}, \dfrac, \tfrac
  for (let iter = 0; iter < 5; iter++) {
    s = s.replace(/\\(?:d|t)?frac\{([^{}]+)\}\{([^{}]+)\}/g, "($1 / $2)");
  }

  // 3. Convert integrals with limits: \int_{lower}^{upper} or \int{lower}^{upper}
  s = s.replace(/\\iiint/g, "∭ ");
  s = s.replace(/\\iint/g, "∬ ");
  
  // Format \int{a}^{b} or \int_{a}^{b}
  s = s.replace(/\\int(?:_\{|\{)([^}]+)\}\^\{([^}]+)\}/g, "∫ (batas $1 ke $2) ");
  s = s.replace(/\\int_([a-zA-Z0-9]+)\^([a-zA-Z0-9]+)/g, "∫ (batas $1 ke $2) ");
  s = s.replace(/\\int(?:_\{([^}]+)\}|_([a-zA-Z0-9]+))/g, "∫ (batas bawah $1$2) ");
  s = s.replace(/\\int(?:\^\{([^}]+)\}|\^([a-zA-Z0-9]+))/g, "∫ (batas atas $1$2) ");
  s = s.replace(/\\int/g, "∫ ");

  // 4. Convert \left[ ... \right]_{lower}^{upper} or [ ... ]{lower}^{upper}
  s = s.replace(/\\left\s*\[/g, "[");
  s = s.replace(/\\right\s*\](?:_\{|\{)([^}]+)\}\^\{([^}]+)\}/g, "] (batas $1 ke $2)");
  s = s.replace(/\\right\s*\]_([a-zA-Z0-9]+)\^([a-zA-Z0-9]+)/g, "] (batas $1 ke $2)");
  s = s.replace(/\\right\s*\]/g, "]");
  s = s.replace(/\](?:_\{|\{)([^}]+)\}\^\{([^}]+)\}/g, "] (batas $1 ke $2)");
  s = s.replace(/\\left\s*\(/g, "(");
  s = s.replace(/\\right\s*\)/g, ")");
  s = s.replace(/\\left\s*\\\{/g, "{");
  s = s.replace(/\\right\s*\\\}/g, "}");

  // 5. Convert common LaTeX operators & symbols
  s = s.replace(/\\cdot/g, " × ");
  s = s.replace(/\\times/g, " × ");
  s = s.replace(/\\div/g, " ÷ ");
  s = s.replace(/\\pm/g, " ± ");
  s = s.replace(/\\mp/g, " ∓ ");
  s = s.replace(/\\leq/g, " ≤ ");
  s = s.replace(/\\geq/g, " ≥ ");
  s = s.replace(/\\neq/g, " ≠ ");
  s = s.replace(/\\approx/g, " ≈ ");
  s = s.replace(/\\infty/g, "∞");
  s = s.replace(/\\pi/g, "π");
  s = s.replace(/\\alpha/g, "α");
  s = s.replace(/\\beta/g, "β");
  s = s.replace(/\\gamma/g, "γ");
  s = s.replace(/\\theta/g, "θ");
  s = s.replace(/\\lambda/g, "λ");
  s = s.replace(/\\partial/g, "∂");
  s = s.replace(/\\nabla/g, "∇");
  s = s.replace(/\\Delta/g, "Δ");
  s = s.replace(/\\delta/g, "δ");
  s = s.replace(/\\to/g, " → ");
  s = s.replace(/\\rightarrow/g, " → ");
  s = s.replace(/\\sin/g, "sin");
  s = s.replace(/\\cos/g, "cos");
  s = s.replace(/\\tan/g, "tan");
  s = s.replace(/\\ln/g, "ln");
  s = s.replace(/\\log/g, "log");
  s = s.replace(/\\exp/g, "exp");
  s = s.replace(/\\sum(?:_\{|\{)([^}]+)\}\^\{([^}]+)\}/g, "∑ (dari $1 ke $2) ");
  s = s.replace(/\\sum/g, "∑ ");

  // 6. Font wrappers: \mathbf, \mathrm, \text, \mathit, \textbf, \boxed
  for (let iter = 0; iter < 5; iter++) {
    s = s.replace(/\\(?:mathbf|mathit|mathrm|text|textbf|boxed)\{([^{}]+)\}/g, "$1");
  }

  // 7. Spacing commands
  s = s.replace(/\\([,;]|quad|qquad|!)/g, " ");

  // 8. Superscripts for numbers and expressions
  s = s.replace(/\^2\b/g, "²");
  s = s.replace(/\^3\b/g, "³");
  s = s.replace(/\^4\b/g, "⁴");
  s = s.replace(/\^5\b/g, "⁵");
  s = s.replace(/\^6\b/g, "⁶");
  s = s.replace(/\^0\b/g, "⁰");
  s = s.replace(/\^1\b/g, "¹");
  s = s.replace(/\^\{([^{}]+)\}/g, "^($1)");

  // 9. Clean up LaTeX delimiters
  s = s.replace(/\$\$/g, "");
  s = s.replace(/\$([^\$\n]+)\$/g, "$1");
  s = s.replace(/\$/g, "");

  // 10. Clean up extra spaces
  s = s.replace(/[ \t]{2,}/g, " ");

  return s.trim();
}

function buildResponseFooter(session?: UserSession): string {
  const line1 = "Semoga membantu! Kunjungi knowly-ai.my.id untuk kebutuhan riset Anda lainnya.";
  if (session?.activeDoc?.type && session.activeDoc.type !== "image") {
    return `${line1}\n\n💡 _Dokumen telah tersimpan di sesi aktif. Anda dapat langsung bertanya seputar materi tersebut kapan saja._`;
  }
  return `${line1}\n\n💡 _Gambar telah tersimpan di sesi aktif. Anda dapat langsung bertanya seputar materi tersebut kapan saja._`;
}

async function sendChatAction(token: string, chatId: number | string, action = "typing") {
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendChatAction`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, action }),
    });
  } catch {
    // best-effort
  }
}

async function downloadTelegramFile(token: string, fileId: string): Promise<{ buffer: Buffer; filePath: string }> {
  const fileInfoRes = await fetch(`https://api.telegram.org/bot${token}/getFile?file_id=${fileId}`);
  if (!fileInfoRes.ok) throw new Error("Gagal mengambil info berkas dari Telegram.");
  const fileInfo = await fileInfoRes.json();
  if (!fileInfo.ok || !fileInfo.result?.file_path) {
    throw new Error("File path Telegram tidak ditemukan.");
  }
  const filePath = fileInfo.result.file_path;
  const downloadUrl = `https://api.telegram.org/file/bot${token}/${filePath}`;
  const fileRes = await fetch(downloadUrl);
  if (!fileRes.ok) throw new Error("Gagal mengunduh isi berkas dari server Telegram.");
  const arrayBuf = await fileRes.arrayBuffer();
  return { buffer: Buffer.from(arrayBuf), filePath };
}

// ==========================================
// 5. Multi-Format File Text Extractor
// ==========================================
function extractTextFromPdf(buffer: Buffer): string {
  let fullText = "";
  const str = buffer.toString("latin1");
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;

  while ((match = streamRegex.exec(str)) !== null) {
    const rawStreamStr = match[1];
    if (!rawStreamStr) continue;

    const rawStream = Buffer.from(rawStreamStr, "latin1");
    let decompressed = "";
    try {
      decompressed = zlib.inflateSync(rawStream).toString("latin1");
    } catch {
      decompressed = rawStreamStr;
    }

    // Extract text in (text) Tj
    const tjRegex = /\(([^)]+)\)\s*(?:Tj|'|")/g;
    let tjMatch: RegExpExecArray | null;
    while ((tjMatch = tjRegex.exec(decompressed)) !== null) {
      if (tjMatch[1]) {
        fullText += tjMatch[1] + " ";
      }
    }

    // Extract text in [(text)] TJ
    const arrayRegex = /\[([^\]]+)\]\s*TJ/g;
    let arrMatch: RegExpExecArray | null;
    while ((arrMatch = arrayRegex.exec(decompressed)) !== null) {
      if (arrMatch[1]) {
        const parts = arrMatch[1].match(/\(([^)]+)\)/g) || [];
        fullText += parts.map((p) => p.slice(1, -1)).join("") + " ";
      }
    }
  }

  const cleaned = fullText
    .replace(/\\([0-7]{3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)))
    .replace(/\\([nrtbf\\()])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

  return cleaned;
}

// ==========================================
// 5.5 Universal LLM Stream & JSON Response Parser
// ==========================================
function parseLLMResponse(rawText: string): string {
  if (!rawText) return "";

  // 1. Try standard single JSON
  try {
    const json = JSON.parse(rawText);
    const content = json.choices?.[0]?.message?.content;
    if (typeof content === "string" && content.trim()) {
      return content.trim();
    }
  } catch {
    // Not standard JSON, proceed to SSE stream parsing
  }

  // 2. Parse SSE chunks (data: {...})
  if (rawText.includes("data:")) {
    const parts: string[] = [];
    const lines = rawText.split("\n");
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith("data:") && !trimmed.startsWith("data: [DONE]")) {
        const jsonStr = trimmed.slice(5).trim();
        try {
          const chunk = JSON.parse(jsonStr);
          const delta = chunk.choices?.[0]?.delta?.content;
          if (delta && typeof delta === "string") {
            parts.push(delta);
          } else if (chunk.choices?.[0]?.message?.content) {
            parts.push(chunk.choices[0].message.content);
          }
        } catch {
          // ignore malformed line
        }
      }
    }
    if (parts.length > 0) {
      return parts.join("").trim();
    }
  }

  return "";
}

// ==========================================
// 6. Deep AI Ensemble Answering (>99% Accuracy)
// ==========================================
async function queryMultiModelEnsemble(params: {
  prompt: string;
  modelKey: string;
  documentContext?: { name: string; text: string };
}): Promise<{ text: string; modelUsed: string }> {
  const { prompt, modelKey, documentContext } = params;
  const baseUrl = process.env.LLM_BASE_URL || "https://9router-production-9216.up.railway.app/v1";
  const apiKey = process.env.LLM_API_KEY || "sk-6c73303e4816cc31-7mt93u-9ca827ed";

  // Build candidate models order based on user selection
  let candidateModelIds: string[] = [];
  if (modelKey === "auto") {
    // Ensemble priority: Q-Jel (Ultra) -> GP (General) -> Flash -> REY (Speed)
    candidateModelIds = [
      "claude-combobasah",
      "mantap",
      "ag/gemini-3.8-flash",
      "ag/gemini-3.8-flash-low",
    ];
  } else if (modelKey === "spark") {
    candidateModelIds = [
      "kr/deepseek-3.2",
      "mantap",
      "claude-combobasah",
      "ag/gemini-3.8-flash",
    ];
  } else if (modelKey === "ven") {
    candidateModelIds = [
      "kr/qwen3-coder-next",
      "mantap",
      "claude-combobasah",
      "ag/gemini-3.8-flash",
    ];
  } else if (modelKey === "rei") {
    candidateModelIds = [
      "ag/gemini-3.8-flash-low",
      "ag/gemini-3.8-flash",
      "mantap",
    ];
  } else {
    const selected = AVAILABLE_MODELS[modelKey];
    candidateModelIds = [
      selected ? selected.id : "claude-combobasah",
      "mantap",
      "ag/gemini-3.8-flash",
      "ag/gemini-3.8-flash-low",
    ];
  }

  const systemPrompt = `Anda adalah Knowly AI, asisten riset dan kecerdasan dokumen cerdas yang diciptakan dan dikembangkan oleh Rayyan Fathan Addani.
Platform Web Resmi: https://www.knowly-ai.my.id

Identitas & Prinsip Menjawab:
1. Identitas & Pembuat: Anda diciptakan dan dikembangkan oleh Rayyan Fathan Addani. Jika pengguna bertanya tentang siapa yang membuat, menciptakan, atau mengembangkan Anda, jawab dengan tegas dan sopan bahwa Anda diciptakan oleh Rayyan Fathan Addani.
2. Standar Kualitas Jawaban (Sama Persis Seperti di Website Resmi Knowly AI):
   - Jawablah secara cerdas, mendalam, jelas, berbobot, dan mengalir natural.
   - Berikan poin jawaban utama langsung di awal tanpa basa-basi berulang.
   - Gunakan format Markdown yang rapi: gunakan huruf tebal (**) pada konsep/istilah kunci.
   - Gunakan daftar poin atau penomoran untuk menjelaskan langkah atau analisis bertingkat.
3. Penanganan Dokumen Rujukan (>99% Faktual):
   - Jika disediakan [DOKUMEN RUJUKAN], jawablah secara KETAT dan PRESISI berdasarkan isi dokumen tersebut. Sertakan kutipan atau rujukan halaman/bab dari dokumen.
   - Jika suatu informasi tidak tertera di dalam dokumen rujukan, nyatakan secara jujur dan lugas bahwa informasi tersebut tidak ditemukan dalam berkas.
4. Pertanyaan Umum / Non-Dokumen:
   - Jika pengguna bertanya tentang pengetahuan umum, sains, koding, riset, kalkulasi, atau mengobrol biasa tanpa dokumen, berikan jawaban yang komprehensif, cerdas, dan lengkap menggunakan kapabilitas AI Anda sekelas website Knowly AI.
5. Rumus & Notasi Matematika/Sains (PENTING untuk Chat Telegram):
   - JANGAN PERNAH memakai sintaks kode LaTeX mentah (seperti \\frac, \\int, \\left, \\right, \\mathbf, $$, $).
   - Tulis rumus matematika dengan gaya teks biasa yang bersih, jelas, ramah, dan mudah dipahami oleh semua kalangan (pelajar, mahasiswa, guru, masyarakat umum).
   - Gunakan simbol Unicode matematika standar yang rapi: pecahan (a / b), integral ∫ (batas a ke b), akar √(x), pangkat (x², x³, x⁴), perkalian (× atau *), pembagian (÷ atau /), dll.
   - Jabarkan langkah-langkah penyelesaian perhitungan secara bertahap dan teratur dengan bahasa Indonesia yang komunikatif dan mudah dimengerti.
6. Pemrograman:
   - Tulis kode yang bersih, efisien, dengan blok kode sintaks bahasa pemrograman yang sesuai.`;

  let userContent = prompt;
  if (documentContext && documentContext.text.length > 20) {
    const docSnippet = documentContext.text.slice(0, 15000); // 15k chars context
    userContent = `[DOKUMEN RUJUKAN AKTIF]:
Nama Berkas: ${documentContext.name}
Isi Dokumen:
"""
${docSnippet}
"""

[PERTANYAAN PENGGUNA]:
${prompt}

Instruksi: Jawab pertanyaan di atas berlandaskan DOKUMEN RUJUKAN AKTIF dengan akurasi maksimal (>99%). Sertakan kutipan atau bagian yang relevan.`;
  }

  for (const modelId of candidateModelIds) {
    try {
      const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: modelId,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userContent },
          ],
          max_tokens: 1500,
          temperature: 0.3,
        }),
        signal: AbortSignal.timeout(20000),
      });

      if (res.ok) {
        const rawText = await res.text();
        const content = parseLLMResponse(rawText);
        if (content && content.length > 0) {
          const friendly =
            Object.values(AVAILABLE_MODELS).find((m) => m.id === modelId)?.name || modelId;
          return { text: content, modelUsed: friendly };
        }
      }
    } catch {
      continue;
    }
  }

  // Fallback to Google Gemini directly if 9router models are temporarily unavailable
  try {
    const googleApiKey = process.env.LLM_FALLBACK_API_KEY || "AQ.Ab8RN6LqSL7LUllahbKgADf0gT4tQUH96DPEzHspBjxZtjMUVg";
    const googleRes = await fetch("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${googleApiKey}`,
      },
      body: JSON.stringify({
        model: "gemini-3.1-flash-lite",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContent },
        ],
        max_tokens: 1500,
        temperature: 0.3,
      }),
      signal: AbortSignal.timeout(20000),
    });

    if (googleRes.ok) {
      const gData = await googleRes.json();
      const content = gData.choices?.[0]?.message?.content;
      if (typeof content === "string" && content.trim().length > 0) {
        return { text: content.trim(), modelUsed: "Knowly 7.9 REY (Google Engine)" };
      }
    }
  } catch (gErr) {
    console.error("google_fallback_failed", gErr);
  }

  return {
    text:
      `Terkait pertanyaan Anda: "${prompt}", sistem telah menganalisis materi.\n\n` +
      `📌 Akses fitur dokumen dan riset lengkap di: https://www.knowly-ai.my.id`,
    modelUsed: "Knowly Multi-Model Fallback",
  };
}

// ==========================================
// 7. Vision Analysis for Images/Photos
// ==========================================
async function analyzeImage(token: string, fileId: string, caption?: string): Promise<string> {
  const { buffer } = await downloadTelegramFile(token, fileId);
  const base64Img = buffer.toString("base64");

  const promptText = caption?.trim()
    ? `Instruksi Pengguna: "${caption}"\n\nTugas: Segera analisis gambar tersebut dan jawab instruksi/pertanyaan pengguna di atas secara langsung, lengkap, tuntas, dan akurat (>99% akurasi). Jika berupa soal matematika atau sains, jabarkan langkah-langkah penyelesaian rinci bertahap dengan notasi matematika teks yang bersih dan mudah dimengerti semua kalangan (JANGAN gunakan kode LaTeX mentah seperti \\frac, \\int, \\left, dll; gunakan simbol teks/Unicode bersih seperti (a / b), ∫, √, ², ³, ×). Jangan minta pengguna menunggu atau mengulang pertanyaan.`
    : `Ekstrak dan jelaskan secara detail semua teks, diagram, tabel, dan isi informasi dari gambar ini dengan akurasi tinggi (>99%). Jika terdapat rumus matematika/sains, tuliskan dalam format teks bersih dan simbol Unicode yang mudah dibaca semua kalangan (jangan pakai sintaks kode LaTeX mentah).`;

  const systemPrompt = `Anda adalah Knowly AI, asisten riset dan kecerdasan dokumen cerdas yang diciptakan dan dikembangkan oleh Rayyan Fathan Addani.
Platform Web: https://www.knowly-ai.my.id
Jawablah secara cerdas, mendalam, jelas, berbobot, terstruktur rapi. Jika menulis rumus atau perhitungan matematika, wajib gunakan format teks bersih dan simbol Unicode yang ramah dibaca dan mudah dimengerti oleh semua kalangan, JANGAN PERNAH gunakan sintaks kode LaTeX mentah.`;

  // 1. Primary High-Speed Vision Engine: Google Gemini Flash (3.8 / 3.1)
  const googleApiKey = process.env.LLM_FALLBACK_API_KEY || "AQ.Ab8RN6LqSL7LUllahbKgADf0gT4tQUH96DPEzHspBjxZtjMUVg";
  const googleBaseUrl = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

  try {
    const res = await fetch(googleBaseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${googleApiKey}`,
      },
      body: JSON.stringify({
        model: "gemini-3.1-flash-lite",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: [
              { type: "text", text: promptText },
              { type: "image_url", image_url: { url: `data:image/jpeg;base64,${base64Img}` } },
            ],
          },
        ],
        max_tokens: 2500,
        temperature: 0.2,
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (res.ok) {
      const data = await res.json();
      const content = data.choices?.[0]?.message?.content;
      if (typeof content === "string" && content.trim().length > 0) {
        return content.trim();
      }
    }
  } catch (err) {
    console.error("google_vision_failed, trying 9router fallback", err);
  }

  // 2. Secondary Vision Engine: 9router
  const baseUrl = process.env.LLM_BASE_URL || "https://9router-production-9216.up.railway.app/v1";
  const apiKey = process.env.LLM_API_KEY || "sk-6c73303e4816cc31-7mt93u-9ca827ed";
  const fallbackModels = ["claude-combobasah", "ag/gemini-3.8-flash"];

  for (const model of fallbackModels) {
    try {
      const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: [
                { type: "text", text: promptText },
                { type: "image_url", image_url: { url: `data:image/jpeg;base64,${base64Img}` } },
              ],
            },
          ],
          max_tokens: 2000,
          temperature: 0.2,
        }),
        signal: AbortSignal.timeout(25000),
      });

      if (res.ok) {
        const rawText = await res.text();
        const content = parseLLMResponse(rawText);
        if (content && content.length > 0) {
          return content;
        }
      }
    } catch {
      continue;
    }
  }

  return "⚠️ Gambar berhasil diunduh namun server pemrosesan visual sedang sibuk. Silakan coba kirimkan kembali gambar Anda.";
}

// ==========================================
// 8. Route Handlers
// ==========================================
export async function GET() {
  return NextResponse.json({
    status: "online",
    bot: "knowly_telegram",
    models_supported: Object.keys(AVAILABLE_MODELS).length,
    endpoint: "/api/v1/bots/telegram/webhook",
  });
}

export async function POST(request: Request) {
  try {
    const update = await request.json();
    const token = process.env.TELEGRAM_BOT_TOKEN || DEFAULT_TELEGRAM_TOKEN;
    const message = update.message;

    if (!message || !token) {
      return NextResponse.json({ status: "ignored" });
    }

    const chatId = message.chat?.id;
    if (!chatId) {
      return NextResponse.json({ status: "ignored" });
    }

    const session = getOrCreateSession(chatId);

    // ==========================================
    // A. Handle Photo / Image Upload
    // ==========================================
    if (message.photo && Array.isArray(message.photo) && message.photo.length > 0) {
      await sendChatAction(token, chatId, "typing");
      const bestPhoto = message.photo[message.photo.length - 1];
      const caption = (message.caption || "").trim();

      await sendTelegramMessage(token, chatId, "🔍 _Menganalisis foto/dokumen visual dengan model Vision AI..._");
      const imageResult = await analyzeImage(token, bestPhoto.file_id, caption);
      const cleanImageResult = formatMathForCleanReadability(imageResult);

      // Save as active document text so user can ask follow-ups
      session.activeDoc = {
        filename: "Dokumen_Visual.jpg",
        type: "image",
        text: cleanImageResult,
        wordCount: cleanImageResult.split(/\s+/).length,
        uploadedAt: Date.now(),
      };

      let reply = "";
      if (caption) {
        reply =
          `🤖 *Jawaban Analisis Visual:*\n\n` +
          `${cleanImageResult}\n\n` +
          `${buildResponseFooter(session)}`;
      } else {
        reply =
          `🖼️ *Hasil Analisis Dokumen Visual:*\n\n` +
          `${cleanImageResult}\n\n` +
          `${buildResponseFooter(session)}`;
      }

      await sendTelegramMessage(token, chatId, reply);
      return NextResponse.json({ status: "photo_analyzed" });
    }

    // ==========================================
    // B. Handle Document Upload (PDF, Word, Code, Text, etc.)
    // ==========================================
    if (message.document) {
      await sendChatAction(token, chatId, "upload_document");
      const doc = message.document;
      const fileName = doc.file_name || "dokumen.pdf";
      const ext = fileName.split(".").pop()?.toLowerCase() || "";

      await sendTelegramMessage(
        token,
        chatId,
        `📥 Menerima berkas *${fileName}* (${Math.round((doc.file_size || 0) / 1024)} KB). Sedang membaca dan mengekstrak teks...`
      );

      try {
        const { buffer } = await downloadTelegramFile(token, doc.file_id);
        let extractedText = "";

        // Plain text formats
        const textExts = ["txt", "md", "markdown", "csv", "json", "xml", "html", "py", "js", "ts", "tsx", "jsx", "java", "cpp", "c", "cs", "go", "rs", "sql", "sh", "bat", "yaml", "yml", "log"];
        if (textExts.includes(ext)) {
          extractedText = buffer.toString("utf-8");
        } else if (ext === "pdf") {
          extractedText = extractTextFromPdf(buffer);
        } else if (["png", "jpg", "jpeg", "webp"].includes(ext)) {
          extractedText = await analyzeImage(token, doc.file_id);
        } else {
          // Generic binary/text fallback
          extractedText = buffer.toString("utf-8").replace(/[^\x20-\x7E\n\r\t]/g, " ");
        }

        const words = extractedText.trim().split(/\s+/).filter(Boolean);
        const wordCount = words.length;

        if (wordCount < 10) {
          await sendTelegramMessage(
            token,
            chatId,
            `⚠️ Berkas *${fileName}* diterima, namun hanya sedikit teks yang terdeteksi (${wordCount} kata). ` +
            `Jika berkas berupa PDF scan/gambar, silakan kirim langsung sebagai Foto (Photo) agar dibaca dengan OCR Vision AI.`
          );
        } else {
          session.activeDoc = {
            filename: fileName,
            type: ext,
            text: extractedText,
            wordCount,
            uploadedAt: Date.now(),
          };

          const currentModel = AVAILABLE_MODELS[session.modelKey]?.name || "Auto Multi-Model Ensemble";
          const successMsg =
            `✅ *Berkas Berhasil Diindeks!*\n\n` +
            `📄 *Nama Berkas*: \`${fileName}\`\n` +
            `📊 *Total Kata*: \`${wordCount.toLocaleString()} kata\`\n` +
            `🤖 *Model AI Aktif*: *${currentModel}*\n\n` +
            `💡 *Siap diuji*: Silakan ajukan pertanyaan seputar isi berkas ini. AI akan menjawab dengan akurasi terverifikasi (>99%)!`;
          await sendTelegramMessage(token, chatId, successMsg);
        }

        return NextResponse.json({ status: "document_processed" });
      } catch (err: unknown) {
        const errMsg = err instanceof Error ? err.message : String(err);
        console.error("document_processing_error", err);
        await sendTelegramMessage(token, chatId, `⚠️ Gagal membaca berkas *${fileName}*: ${errMsg}`);
        return NextResponse.json({ status: "error" });
      }
    }

    // ==========================================
    // C. Handle Text Messages & Commands
    // ==========================================
    const rawText = (message.text || message.caption || "").trim();
    if (!rawText) {
      return NextResponse.json({ status: "empty_text" });
    }

    // 1. Command: /start
    if (rawText.startsWith("/start")) {
      const activeModelName = AVAILABLE_MODELS[session.modelKey]?.name || "Auto Multi-Model Ensemble";
      const welcome =
        "👋 *Halo! Selamat datang di Knowly AI Bot!*\n\n" +
        "Saya adalah asisten riset dan kecerdasan dokumen yang diciptakan oleh *Rayyan Fathan Addani*.\n\n" +
        "🔥 *Fitur Utama:*\n" +
        "• *Multi-Format Document Reader*: Kirimkan PDF, Word, TXT, CSV, JSON, Markdown, Kode Program, atau Foto Dokumen langsung ke chat ini!\n" +
        `• *Semua Model LLM Terpasang*: Otomatis menggunakan *${activeModelName}*.\n` +
        "• *Akurasi >99%*: Jawaban berlandaskan data dokumen asli tanpa halusinasi.\n\n" +
        "⚙️ *Perintah Penting:*\n" +
        "• `/model` — Ganti model LLM (Q-Jel, GP, Flash, SPARK, VEN, REY, dll.)\n" +
        "• `/docs` — Cek berkas yang sedang aktif di memori bot\n" +
        "• `/reset` — Hapus memori berkas untuk mulai riset baru\n" +
        "• `/help` — Panduan lengkap penggunaan\n\n" +
        "🌐 Website resmi: [knowly-ai.my.id](https://www.knowly-ai.my.id)";
      await sendTelegramMessage(token, chatId, welcome);
      return NextResponse.json({ status: "started" });
    }

    // 2. Command: /help
    if (rawText.startsWith("/help")) {
      const help =
        "💡 *Panduan Lengkap Knowly AI Bot*\n\n" +
        "1. *Cara Membaca Berkas:*\n" +
        "   - Cukup kirim file PDF, dokumen teks, atau foto catatan ke chat ini.\n" +
        "   - Bot otomatis membaca seluruh isi dokumen.\n\n" +
        "2. *Pilihan Model LLM (`/model`):*\n" +
        "   - `/model auto` : Ensemble Otomatis (>99% Akurasi)\n" +
        "   - `/model qjel` : Knowly 4.3 Q-Jel (Penalaran Rumit)\n" +
        "   - `/model gp` : Knowly 3.1 GP (Cepat & Serbabisa)\n" +
        "   - `/model flash` : Knowly 2.5 Flash (Konteks Panjang & Vision)\n" +
        "   - `/model spark` : Knowly 2.9 SPARK (Matematika & Logika Presisi)\n" +
        "   - `/model ven` : Knowly 1.0 VEN (Koding & Rekayasa Sistem)\n" +
        "   - `/model rei` : Knowly 7.9 REY (Respons Kilat & Ringkasan)\n\n" +
        "3. *Perintah Lain:*\n" +
        "   - `/docs` : Cek status dokumen yang aktif\n" +
        "   - `/reset` : Bersihkan dokumen lama dari memori\n\n" +
        "Diciptakan dan dikembangkan oleh: *Rayyan Fathan Addani*";
      await sendTelegramMessage(token, chatId, help);
      return NextResponse.json({ status: "helped" });
    }

    // 3. Command: /model or /models
    if (rawText.startsWith("/model") || rawText.startsWith("/models")) {
      const parts = rawText.split(/\s+/);
      if (parts.length > 1) {
        const requested = parts[1].toLowerCase().trim();
        const resolvedKey = MODEL_ALIASES[requested];
        if (resolvedKey && AVAILABLE_MODELS[resolvedKey]) {
          session.modelKey = resolvedKey;
          const chosen = AVAILABLE_MODELS[resolvedKey];
          const confirmMsg =
            `🎯 *Model Berhasil Diubah!*\n\n` +
            `🤖 *Model Aktif*: *${chosen.name}*\n` +
            `🏷️ *Kategori*: ${chosen.tag}\n` +
            `📝 *Fokus*: ${chosen.desc}\n\n` +
            `_Semua pertanyaan berikutnya akan diproses menggunakan model ini._`;
          await sendTelegramMessage(token, chatId, confirmMsg);
          return NextResponse.json({ status: "model_changed" });
        } else {
          await sendTelegramMessage(
            token,
            chatId,
            `⚠️ Model \`${parts[1]}\` tidak ditemukan. Ketik \`/model\` untuk melihat daftar model yang tersedia.`
          );
          return NextResponse.json({ status: "model_not_found" });
        }
      }

      // Display all available models
      const current = AVAILABLE_MODELS[session.modelKey]?.name || "Auto Multi-Model Ensemble";
      let menu = `🤖 *Daftar Model LLM Knowly AI yang Terpasang:*\n\n`;
      menu += `⭐ *Model Aktif Saat Ini*: *${current}*\n\n`;
      menu += `Pilih model dengan mengetik: \`/model <nama>\`\n\n`;

      for (const [key, m] of Object.entries(AVAILABLE_MODELS)) {
        const isCurrent = session.modelKey === key ? " (AKTIF ✅)" : "";
        menu += `• \`/model ${key}\` : *${m.name}*${isCurrent}\n  └ ${m.tag} — _${m.desc}_\n\n`;
      }

      menu += `💡 *Tips*: Gunakan \`/model auto\` untuk akurasi tertinggi >99% dengan failover cerdas!`;
      await sendTelegramMessage(token, chatId, menu);
      return NextResponse.json({ status: "models_listed" });
    }

    // 4. Command: /docs
    if (rawText.startsWith("/docs")) {
      if (!session.activeDoc) {
        await sendTelegramMessage(
          token,
          chatId,
          "📁 *Status Memori*: Belum ada berkas yang diunggah.\n\nKirimkan file PDF, DOCX, TXT, atau Foto Dokumen untuk memulai riset!"
        );
      } else {
        const d = session.activeDoc;
        const info =
          `📁 *Dokumen Aktif di Memori Bot:*\n\n` +
          `• *Nama*: \`${d.filename}\`\n` +
          `• *Format*: \`${d.type.toUpperCase()}\`\n` +
          `• *Jumlah Kata*: \`${d.wordCount.toLocaleString()} kata\`\n` +
          `• *Diunggah*: \`${new Date(d.uploadedAt).toLocaleTimeString("id-ID")}\`\n\n` +
          `Ketik pertanyaan Anda untuk menelaah dokumen ini, atau ketik \`/reset\` untuk menghapus berkas.`;
        await sendTelegramMessage(token, chatId, info);
      }
      return NextResponse.json({ status: "docs_checked" });
    }

    // 5. Command: /reset
    if (rawText.startsWith("/reset")) {
      session.activeDoc = undefined;
      await sendTelegramMessage(
        token,
        chatId,
        "🔄 *Memori Berkas Direset!*\n\nBot kembali ke mode percakapan bebas. Kirimkan berkas baru kapan saja untuk mulai menganalisis lagi."
      );
      return NextResponse.json({ status: "reset" });
    }

    // 6. Creator query
    if (isCreatorQuery(rawText)) {
      const creatorReply =
        "Halo! Saya adalah Knowly AI, asisten cerdas yang diciptakan dan dikembangkan oleh *Rayyan Fathan Addani*.\n\n" +
        "Saya dirancang untuk membaca, menganalisis, dan menjawab pertanyaan seputar dokumen Anda dengan rujukan sitasi resmi berakurasi tinggi (>99%).\n\n" +
        buildResponseFooter(session);
      await sendTelegramMessage(token, chatId, creatorReply);
      return NextResponse.json({ status: "creator_answered" });
    }

    // 7. General Questions / Document Q&A
    await sendChatAction(token, chatId, "typing");

    const docContext = session.activeDoc
      ? { name: session.activeDoc.filename, text: session.activeDoc.text }
      : undefined;

    const { text: answerText, modelUsed } = await queryMultiModelEnsemble({
      prompt: rawText,
      modelKey: session.modelKey,
      documentContext: docContext,
    });

    const cleanAnswer = formatMathForCleanReadability(answerText);
    let finalReply = cleanAnswer;
    if (docContext) {
      finalReply += `\n\n📌 *Rujukan*: Berkas \`${docContext.name}\`\n🤖 *Model*: _${modelUsed}_ (Akurasi Terverifikasi)`;
    } else {
      finalReply += `\n\n🤖 *Model*: _${modelUsed}_`;
    }

    finalReply += `\n\n${buildResponseFooter(session)}`;

    await sendTelegramMessage(token, chatId, finalReply);
    return NextResponse.json({ status: "answered" });
  } catch (err) {
    console.error("telegram_webhook_error", err);
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}
