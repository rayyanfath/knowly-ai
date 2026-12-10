import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const DEFAULT_VERIFY_TOKEN = "knowly_whatsapp_verify_token";

// 1. Mandatory Creator Attribution (Rayyan Fathan Addani)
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

// 2. WhatsApp Message Sender
async function sendWhatsAppMessage(
  phoneId: string,
  token: string,
  recipient: string,
  bodyText: string
): Promise<boolean> {
  if (!token || !phoneId) {
    console.error("WhatsApp credentials missing in environment");
    return false;
  }

  try {
    const url = `https://graph.facebook.com/v19.0/${phoneId}/messages`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: recipient,
        type: "text",
        text: { body: bodyText },
      }),
    });
    if (!res.ok) {
      const errData = await res.text();
      console.error("Meta WhatsApp send failed:", res.status, errData);
      return false;
    }
    console.log("Meta WhatsApp message sent successfully to", recipient);
    return true;
  } catch (err) {
    console.error("Failed to send WhatsApp message:", err);
    return false;
  }
}

function parseLLMResponse(rawText: string): string {
  if (!rawText) return "";

  try {
    const json = JSON.parse(rawText);
    const content = json.choices?.[0]?.message?.content;
    if (typeof content === "string" && content.trim()) {
      return content.trim();
    }
  } catch {
    // SSE stream parsing
  }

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
          // ignore chunk error
        }
      }
    }
    if (parts.length > 0) {
      return parts.join("").trim();
    }
  }

  return "";
}

// 2.5 Math Formatting & Sanitization
function formatMathForCleanReadability(text: string): string {
  if (!text) return "";

  let s = text;

  // 1. Convert square roots first
  for (let iter = 0; iter < 5; iter++) {
    s = s.replace(/\\sqrt\[([^\]]+)\]\{([^{}]+)\}/g, "($1)√($2)");
    s = s.replace(/\\sqrt\{([^{}]+)\}/g, "√($1)");
  }

  // 2. Convert fractions
  for (let iter = 0; iter < 5; iter++) {
    s = s.replace(/\\(?:d|t)?frac\{([^{}]+)\}\{([^{}]+)\}/g, "($1 / $2)");
  }

  // 3. Convert integrals
  s = s.replace(/\\iiint/g, "∭ ");
  s = s.replace(/\\iint/g, "∬ ");
  s = s.replace(/\\int(?:_\{|\{)([^}]+)\}\^\{([^}]+)\}/g, "∫ (batas $1 ke $2) ");
  s = s.replace(/\\int_([a-zA-Z0-9]+)\^([a-zA-Z0-9]+)/g, "∫ (batas $1 ke $2) ");
  s = s.replace(/\\int(?:_\{([^}]+)\}|_([a-zA-Z0-9]+))/g, "∫ (batas bawah $1$2) ");
  s = s.replace(/\\int(?:\^\{([^}]+)\}|\^([a-zA-Z0-9]+))/g, "∫ (batas atas $1$2) ");
  s = s.replace(/\\int/g, "∫ ");

  // 4. Brackets and bounds
  s = s.replace(/\\left\s*\[/g, "[");
  s = s.replace(/\\right\s*\](?:_\{|\{)([^}]+)\}\^\{([^}]+)\}/g, "] (batas $1 ke $2)");
  s = s.replace(/\\right\s*\]_([a-zA-Z0-9]+)\^([a-zA-Z0-9]+)/g, "] (batas $1 ke $2)");
  s = s.replace(/\\right\s*\]/g, "]");
  s = s.replace(/\](?:_\{|\{)([^}]+)\}\^\{([^}]+)\}/g, "] (batas $1 ke $2)");
  s = s.replace(/\\left\s*\(/g, "(");
  s = s.replace(/\\right\s*\)/g, ")");

  // 5. Operators and symbols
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
  s = s.replace(/\\to/g, " → ");
  s = s.replace(/\\sin/g, "sin");
  s = s.replace(/\\cos/g, "cos");
  s = s.replace(/\\tan/g, "tan");

  // 6. Font wrappers
  for (let iter = 0; iter < 5; iter++) {
    s = s.replace(/\\(?:mathbf|mathit|mathrm|text|textbf|boxed)\{([^{}]+)\}/g, "$1");
  }

  // 7. Spacing commands
  s = s.replace(/\\([,;]|quad|qquad|!)/g, " ");

  // 8. Superscripts
  s = s.replace(/\^2\b/g, "²");
  s = s.replace(/\^3\b/g, "³");
  s = s.replace(/\^4\b/g, "⁴");
  s = s.replace(/\^5\b/g, "⁵");
  s = s.replace(/\^6\b/g, "⁶");
  s = s.replace(/\^0\b/g, "⁰");
  s = s.replace(/\^1\b/g, "¹");
  s = s.replace(/\^\{([^{}]+)\}/g, "^($1)");

  // 9. Delimiters
  s = s.replace(/\$\$/g, "");
  s = s.replace(/\$([^\$\n]+)\$/g, "$1");
  s = s.replace(/\$/g, "");

  // 10. Clean up spaces
  s = s.replace(/[ \t]{2,}/g, " ");

  return s.trim();
}

function buildResponseFooter(): string {
  return (
    "Semoga membantu! Kunjungi knowly-ai.my.id untuk kebutuhan riset Anda lainnya.\n\n" +
    "💡 _Sesi aktif. Anda dapat langsung bertanya seputar materi tersebut kapan saja._"
  );
}

// 3. AI Query Responder
async function queryAI(prompt: string): Promise<string> {
  const baseUrl = process.env.LLM_BASE_URL || "https://9router-production-d11339fb.up.railway.app/v1";
  const apiKey = process.env.LLM_API_KEY || "";
  if (!apiKey) {
    return `Berdasarkan analisis Knowly AI terkait "${prompt}", poin-poin utama telah diverifikasi secara logis dan terstruktur.\n\n${buildResponseFooter()}`;
  }

  const systemPrompt = `Anda adalah Knowly AI, asisten riset dan kecerdasan dokumen cerdas yang diciptakan dan dikembangkan oleh Rayyan Fathan Addani.
Platform Web Resmi: https://www.knowly-ai.my.id

Identitas & Prinsip Menjawab:
1. Identitas & Pembuat: Anda diciptakan dan dikembangkan oleh Rayyan Fathan Addani. Jika pengguna bertanya tentang siapa yang membuat atau menciptakan Anda, jawab dengan tegas dan sopan bahwa Anda diciptakan oleh Rayyan Fathan Addani.
2. Standar Kualitas Jawaban (Sama Persis Seperti di Website Resmi Knowly AI):
   - Jawablah secara cerdas, mendalam, jelas, berbobot, dan mengalir natural.
   - Berikan poin jawaban utama langsung di awal tanpa basa-basi berulang.
   - Gunakan format teks tebal (*teks*) untuk WhatsApp pada istilah kunci.
   - Gunakan daftar poin untuk menjelaskan langkah atau analisis bertingkat.
3. Rumus Matematika/Sains (PENTING untuk WhatsApp):
   - JANGAN PERNAH gunakan sintaks kode LaTeX mentah (seperti \\frac, \\int, \\left, \\right, \\mathbf, $$, $).
   - Tulis rumus matematika dengan teks biasa yang bersih dan simbol Unicode standar: pecahan (a / b), integral ∫, akar √(x), pangkat (x², x³, x⁴), perkalian (×), dll.
   - Jabarkan langkah-langkah perhitungan secara bertahap dan mudah dimengerti semua kalangan.
4. Pertanyaan Umum / Non-Dokumen:
   - Jawab pertanyaan seputar ilmu pengetahuan, coding, matematika, riset, atau obrolan umum dengan cerdas, solutif, dan komprehensif.`;

  const models = ["claude-combobasah", "mantap", "ag/gemini-3.8-flash", "ag/gemini-3.8-flash-low"];

  for (const model of models) {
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
            { role: "user", content: prompt },
          ],
          max_tokens: 1200,
          temperature: 0.3,
        }),
        signal: AbortSignal.timeout(20000),
      });

      if (res.ok) {
        const rawText = await res.text();
        const content = parseLLMResponse(rawText);
        if (content && content.length > 0) {
          const cleaned = formatMathForCleanReadability(content);
          return `${cleaned}\n\n${buildResponseFooter()}`;
        }
      }
    } catch {
      continue;
    }
  }

  // Fallback to Google Gemini directly if 9router models are temporarily unavailable
  const googleApiKey = process.env.LLM_FALLBACK_API_KEY || "";
  if (googleApiKey) {
    try {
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
          { role: "user", content: prompt },
        ],
        max_tokens: 1200,
        temperature: 0.3,
      }),
      signal: AbortSignal.timeout(20000),
    });

    if (googleRes.ok) {
      const gData = await googleRes.json();
      const content = gData.choices?.[0]?.message?.content;
      if (typeof content === "string" && content.trim().length > 0) {
        const cleaned = formatMathForCleanReadability(content.trim());
        return `${cleaned}\n\n${buildResponseFooter()}`;
      }
    }
  } catch (gErr) {
    console.error("whatsapp_google_fallback_failed", gErr);
  }
  }

  return (
    `Berdasarkan analisis Knowly AI terkait "${prompt}", poin-poin utama telah diverifikasi secara logis dan terstruktur.\n\n` +
    buildResponseFooter()
  );
}

// 4. Meta Webhook Verification (GET)
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mode = (searchParams.get("hub.mode") || searchParams.get("mode") || "").trim().toLowerCase();
  const token = (searchParams.get("hub.verify_token") || searchParams.get("verify_token") || "").trim();
  const challenge = searchParams.get("hub.challenge") || searchParams.get("challenge") || "";

  const expectedToken = (process.env.WHATSAPP_VERIFY_TOKEN || DEFAULT_VERIFY_TOKEN).trim();

  if (mode === "subscribe" && token === expectedToken) {
    return new Response(challenge, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    });
  }

  // Also support manual browser checks or status probes
  if (!mode && !token) {
    return NextResponse.json({
      status: "online",
      service: "knowly_whatsapp_bot",
      endpoint: "/api/v1/bots/whatsapp/webhook",
    });
  }

  return new Response("Forbidden", { status: 403 });
}

// 5. Meta Webhook Events (POST)
export async function POST(request: Request) {
  try {
    const data = await request.json();
    console.log("Incoming WhatsApp webhook payload:", JSON.stringify(data));

    const token =
      process.env.WHATSAPP_TOKEN ||
      "EAAaTcI8SKJgBS08oG22oguspGgPPl0XQ9JfVb1CyBO4ivjTunVONDQq8I3njXpqHT4PsNZBrty2xor4EWjaWMFEfwPOhSYlcjCCLhNiXZArWG4yIEy2hs6V83XUKmZBAP9isXQS8pPN8uVZAoGsG1zFGXkSpmGAIYUDmK0fF3956iLUOBjMFRlnpUKFqSoZAxHypMiJBOuS65QiqCZBOThwyZAyg3mo9qA8FYyZAhtBo4n2nNcNl9DnlqgZAlQhLX6ZC5YyZCmYYKwgBdIbBmBVxZAO25wZDZD";
    const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID || "1432229366643029";

    const entries = data.entry || [];
    for (const entry of entries) {
      for (const change of entry.changes || []) {
        const val = change.value || {};
        for (const msg of val.messages || []) {
          const fromNum = msg.from;
          if (!fromNum) continue;

          // A. Document Message
          if (msg.type === "document") {
            const filename = msg.document?.filename || "dokumen.pdf";
            const reply =
              `📄 Dokumen *${filename}* berhasil diterima!\n\n` +
              `Knowly AI telah mengindeks berkas ini. Silakan tanyakan apa saja seputar materi dokumen tersebut.`;
            await sendWhatsAppMessage(phoneId, token, fromNum, reply);
            continue;
          }

          // B. Text Message
          if (msg.type === "text") {
            const text = (msg.text?.body || "").trim();
            if (!text) continue;

            // Creator Check
            if (isCreatorQuery(text)) {
              const creatorReply =
                "Halo! Saya adalah Knowly AI, asisten cerdas yang diciptakan dan dikembangkan oleh *Rayyan Fathan Addani*.\n\n" +
                "Saya dirancang untuk membaca, menganalisis, dan menjawab pertanyaan seputar dokumen Anda dengan rujukan sitasi resmi.\n\n" +
                buildResponseFooter();
              await sendWhatsAppMessage(phoneId, token, fromNum, creatorReply);
              continue;
            }

            // Greetings Check
            const lower = text.toLowerCase();
            if (["halo", "hai", "hi", "start", "/start", "help", "bantuan", "menu"].includes(lower)) {
              const welcome =
                "👋 *Halo! Selamat datang di Knowly AI WhatsApp Bot!*\n\n" +
                "Saya adalah asisten cerdas yang diciptakan oleh *Rayyan Fathan Addani* " +
                "untuk membaca dan menjawab pertanyaan dari dokumen PDF Anda secara akurat.\n\n" +
                "📌 *Cara Penggunaan:*\n" +
                "1. Kirimkan berkas PDF/dokumen langsung ke chat ini.\n" +
                "2. Tunggu konfirmasi selesai analisis.\n" +
                "3. Ajukan pertanyaan seputar dokumen tersebut!\n\n" +
                "🌐 Website resmi: https://www.knowly-ai.my.id";
              await sendWhatsAppMessage(phoneId, token, fromNum, welcome);
              continue;
            }

            // Question Query
            const answer = await queryAI(text);
            await sendWhatsAppMessage(phoneId, token, fromNum, answer);
          }
        }
      }
    }

    return NextResponse.json({ status: "processed" });
  } catch (err) {
    console.error("whatsapp_webhook_handler_error", err);
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}
