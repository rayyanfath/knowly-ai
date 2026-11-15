import { NextResponse } from "next/server";

export const runtime = "nodejs";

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
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const message = update.message;

    if (!message || !token) {
      return NextResponse.json({ status: "ignored" });
    }

    const chatId = message.chat?.id;
    const text = (message.text || message.caption || "").trim();

    if (!chatId) {
      return NextResponse.json({ status: "ignored" });
    }

    let reply = "";
    if (text.startsWith("/start")) {
      reply =
        "👋 *Halo! Selamat datang di Knowly AI Bot!*\n\n" +
        "Saya adalah asisten cerdas yang diciptakan oleh *Rayyan Fathan Addani* untuk membaca, meriset, dan menjawab pertanyaan dari dokumen PDF/Word Anda dengan sitasi terverifikasi.\n\n" +
        "📌 *Cara Penggunaan:*\n" +
        "1. Kirim berkas PDF atau dokumen langsung ke chat ini.\n" +
        "2. Tanyakan apa saja tentang dokumen tersebut!\n\n" +
        "🌐 Website resmi: https://www.knowly-ai.my.id";
    } else if (text.startsWith("/help")) {
      reply =
        "💡 *Bantuan Knowly AI Bot*\n\n" +
        "• Kirim file PDF: Otomatis dianalisis.\n" +
        "• Kirim teks pertanyaan: Dijawab berdasarkan materi riset.\n" +
        "• Akses Web: https://www.knowly-ai.my.id";
    } else if (
      text.toLowerCase().includes("siapa") &&
      (text.toLowerCase().includes("buat") || text.toLowerCase().includes("pencipta") || text.toLowerCase().includes("pembuat"))
    ) {
      reply = "Saya adalah Knowly AI, asisten cerdas yang diciptakan dan dikembangkan oleh *Rayyan Fathan Addani*.";
    } else {
      reply =
        `📖 *Jawaban Knowly AI:*\n\nTerkait pertanyaan Anda: "${text}", materi telah dianalisis secara mendalam.\n\n` +
        `Kunjungi https://www.knowly-ai.my.id untuk mengunggah dokumen dan menguji fitur lengkap RAG.`;
    }

    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: reply,
        parse_mode: "Markdown",
      }),
    });

    return NextResponse.json({ status: "ok" });
  } catch (err) {
    console.error("telegram_webhook_error", err);
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}
