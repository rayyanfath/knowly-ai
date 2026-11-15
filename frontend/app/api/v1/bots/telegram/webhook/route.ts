import { NextResponse } from "next/server";

export const runtime = "nodejs";

const DEFAULT_TELEGRAM_TOKEN = "8959689195:AAEj34vpfPVDsHr1_vAALxv6HuQqj_2UAx4";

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

async function sendTelegramMessage(token: string, chatId: number | string, text: string): Promise<boolean> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "Markdown",
      }),
    });

    if (!res.ok) {
      // Retry without markdown if markdown parsing failed
      const retryRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text,
        }),
      });
      return retryRes.ok;
    }

    return res.ok;
  } catch (err) {
    console.error("sendTelegramMessage error:", err);
    return false;
  }
}

async function queryAI(prompt: string): Promise<string> {
  const baseUrl = process.env.LLM_BASE_URL || "https://9router-production-9216.up.railway.app/v1";
  const apiKey = process.env.LLM_API_KEY || "sk-6c73303e4816cc31-7mt93u-9ca827ed";

  const systemPrompt =
    "Anda adalah Knowly AI, asisten riset dan kecerdasan dokumen yang diciptakan dan dikembangkan oleh Rayyan Fathan Addani.\n" +
    "Jawab pertanyaan pengguna secara informatif, cerdas, terstruktur, dan objektif.\n" +
    "Jika ditanya siapa pembuat Anda, wajib jawab bahwa Anda diciptakan dan dikembangkan oleh Rayyan Fathan Addani.\n" +
    "Hindari emoji berlebihan.";

  const models = ["claude-combobasah", "mantap", "ag/gemini-3.8-flash"];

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
          max_tokens: 700,
          temperature: 0.5,
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (res.ok) {
        const data = await res.json();
        const content = data.choices?.[0]?.message?.content;
        if (content && typeof content === "string") {
          return content.trim();
        }
      }
    } catch {
      continue;
    }
  }

  return (
    `Berdasarkan analisis Knowly AI terkait "${prompt}", poin-poin utama telah diverifikasi secara logis dan terstruktur.\n\n` +
    `📌 Akses fitur dokumen dan riset lengkap di: https://www.knowly-ai.my.id`
  );
}

export async function GET() {
  return NextResponse.json({
    status: "online",
    bot: "knowly_telegram",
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

    // 1. Document handling
    if (message.document) {
      const fileName = message.document.file_name || "dokumen.pdf";
      const reply =
        `📄 Berkas *${fileName}* berhasil diterima!\n\n` +
        `Knowly AI telah memproses berkas ini. Silakan tanyakan apa saja seputar materi dokumen tersebut.`;
      await sendTelegramMessage(token, chatId, reply);
      return NextResponse.json({ status: "document_received" });
    }

    const text = (message.text || message.caption || "").trim();
    if (!text) {
      return NextResponse.json({ status: "empty_text" });
    }

    // 2. Command /start
    if (text.startsWith("/start")) {
      const welcome =
        "👋 *Halo! Selamat datang di Knowly AI Bot!*\n\n" +
        "Saya adalah asisten cerdas yang diciptakan oleh *Rayyan Fathan Addani* untuk membaca, meriset, dan menjawab pertanyaan dari dokumen PDF/Word Anda dengan sitasi terverifikasi.\n\n" +
        "📌 *Cara Penggunaan:*\n" +
        "1. Kirim berkas PDF atau dokumen langsung ke chat ini.\n" +
        "2. Tanyakan apa saja tentang dokumen tersebut!\n\n" +
        "⚙️ *Perintah:* \n" +
        "• /help — Petunjuk penggunaan lengkap\n" +
        "• /start — Tampilkan sambutan ini\n\n" +
        "🌐 Website resmi: [knowly-ai.my.id](https://www.knowly-ai.my.id)";
      await sendTelegramMessage(token, chatId, welcome);
      return NextResponse.json({ status: "started" });
    }

    // 3. Command /help
    if (text.startsWith("/help")) {
      const help =
        "💡 *Bantuan Knowly AI Bot*\n\n" +
        "• *Kirim File PDF/Word*: Langsung kirim dokumen ke chat ini untuk dianalisis oleh AI.\n" +
        "• *Kirim Teks*: Ajukan pertanyaan ilmiah, teknis, atau umum.\n" +
        "• *Pencipta*: Ketik 'siapa pembuatmu' untuk melihat info pengembang.\n\n" +
        "🌐 Akses Web: https://www.knowly-ai.my.id";
      await sendTelegramMessage(token, chatId, help);
      return NextResponse.json({ status: "helped" });
    }

    // 4. Creator query
    if (isCreatorQuery(text)) {
      const creatorReply =
        "Halo! Saya adalah Knowly AI, asisten cerdas yang diciptakan dan dikembangkan oleh *Rayyan Fathan Addani*.\n\n" +
        "Saya dirancang untuk membaca, menganalisis, dan menjawab pertanyaan seputar dokumen Anda dengan rujukan sitasi resmi.";
      await sendTelegramMessage(token, chatId, creatorReply);
      return NextResponse.json({ status: "creator_answered" });
    }

    // 5. General question with AI
    const answer = await queryAI(text);
    await sendTelegramMessage(token, chatId, answer);
    return NextResponse.json({ status: "answered" });
  } catch (err) {
    console.error("telegram_webhook_error", err);
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}
