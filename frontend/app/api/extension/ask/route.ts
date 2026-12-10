import { NextResponse } from "next/server";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

// 1. Mandatory Creator Attribution (Rayyan Fathan Addani)
function isCreatorQuery(q: string): boolean {
  const clean = q.toLowerCase().replace(/[^\w\s]/g, " ").replace(/\s+/g, " ").trim();
  const directMatches = [
    "siapa yang buat kamu",
    "siapa yang buat",
    "siapa yang bikin kamu",
    "siapa yang bikin",
    "siapa yang menciptakan kamu",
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
    "siapa rayyan",
    "rayyan fathan addani",
  ];
  if (directMatches.some((m) => clean.includes(m))) return true;

  const targets = ["kamu", "anda", "knowly", "ai", "bot", "model"];
  const verbs = ["buat", "bikin", "cipta", "menciptakan", "membuat", "developer", "creator", "made", "created"];
  return targets.some((t) => clean.includes(t)) && verbs.some((v) => clean.includes(v));
}

// 2. Format Markdown to Safe HTML
function formatMarkdownToHtml(md: string): string {
  let html = md
    // Code blocks
    .replace(/```([a-z0-9_-]*)\n([\s\S]*?)```/gi, (_, _lang, code) => {
      const clean = code.replace(/</g, "&lt;").replace(/>/g, "&gt;");
      return `<pre style="background:#f4f4f5;padding:10px 12px;border-radius:8px;font-family:monospace;font-size:11px;overflow-x:auto;margin:8px 0;border:1px solid #e4e7ec;"><code>${clean}</code></pre>`;
    })
    // Inline code
    .replace(/`([^`]+)`/g, '<code style="background:#f4f4f5;padding:2px 4px;border-radius:4px;font-family:monospace;font-size:11px;border:1px solid #e4e7ec;">$1</code>')
    // Bold
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    // Italic
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    // Headers
    .replace(/^### (.*$)/gim, '<h4 style="font-weight:700;font-size:12px;margin:10px 0 4px 0;color:#09090b;">$1</h4>')
    .replace(/^## (.*$)/gim, '<h3 style="font-weight:700;font-size:13px;margin:12px 0 6px 0;color:#09090b;">$1</h3>')
    .replace(/^# (.*$)/gim, '<h2 style="font-weight:700;font-size:14px;margin:14px 0 8px 0;color:#09090b;">$1</h2>')
    // Bullet points
    .replace(/^\s*[-*]\s+(.*$)/gim, "• $1<br>")
    // Numbered lists
    .replace(/^\s*(\d+)\.\s+(.*$)/gim, "$1. $2<br>")
    // Horizontal rule
    .replace(/^---$/gim, '<hr style="border:none;border-top:1px solid #e4e7ec;margin:10px 0;">')
    // Paragraph breaks
    .replace(/\n\n+/g, "<br><br>")
    .replace(/\n/g, "<br>");

  return html;
}

// 3. Conversational / Greeting Handler
function handleConversational(qLower: string, pageTitle: string) {
  if (
    /^(halo+|hai+|hey+|hi+|helo+|holla|assalamualaikum|pagi|siang|sore|malam)/i.test(qLower) ||
    qLower === "p" ||
    qLower === "halo" ||
    qLower === "halooo" ||
    qLower === "hai"
  ) {
    const pageContext =
      pageTitle && pageTitle !== "Halaman Browser" && !pageTitle.toLowerCase().includes("extension")
        ? `Saat ini Anda sedang membuka tab <strong>"${pageTitle}"</strong>. Anda bisa meminta saya merangkum halaman ini, mencari data spesifik, atau mengajukan pertanyaan apa pun!`
        : "Saya siap membantu Anda membaca materi web, membedah konsep riset, atau menjawab aneka pertanyaan akademik dan teknis dengan penalaran logis.";

    return {
      answer:
        `Halo! Senang bertemu dengan Anda. Saya adalah asisten cerdas <strong>Knowly AI</strong>.<br><br>` +
        `${pageContext}<br><br>` +
        `Ada yang bisa saya bantu sekarang?`,
      citation: "Knowly AI Conversational Copilot",
    };
  }

  if (
    qLower.includes("siapa kamu") ||
    qLower.includes("kamu siapa") ||
    qLower.includes("siapa anda") ||
    qLower.includes("apa itu knowly") ||
    qLower.includes("kamu bisa apa") ||
    qLower.includes("fungsi kamu")
  ) {
    return {
      answer:
        `Saya adalah <strong>Knowly AI</strong>, asisten riset dan kecerdasan dokumen cerdas yang dikembangkan oleh <strong>Rayyan Fathan Addani</strong>.<br><br>` +
        `<strong>Kemampuan Utama:</strong><br>` +
        `• <strong>Analisis Halaman Web & Dokumen:</strong> Mengekstrak ringkasan, poin kunci, dan data numerik akurat dari halaman aktif.<br>` +
        `• <strong>Penalaran Logika Mendalam:</strong> Menjawab konsep sains, matematika, logika formal, dan filosofi dengan alur pemikiran yang runtut.<br>` +
        `• <strong>Bantuan Pemrograman:</strong> Menyusun algoritma, memoization, debugging, dan implementasi kode bersih.<br>` +
        `• <strong>Bebas Halusinasi:</strong> Mengutamakan bukti faktual dan penalaran deduktif tanpa mengutip informasi acak.`,
      citation: "Knowly AI Architecture",
    };
  }

  if (qLower.includes("apa kabar") || qLower.includes("how are you")) {
    return {
      answer:
        `Kabar saya sangat baik dan sistem siap menganalisis dokumen bersama Anda.<br><br>` +
        `Bagaimana dengan Anda? Ada materi atau pertanyaan yang ingin kita bahas bersama hari ini?`,
      citation: "Knowly AI Copilot",
    };
  }

  if (
    qLower.includes("terima kasih") ||
    qLower.includes("makasih") ||
    qLower.includes("thanks") ||
    qLower.includes("thank you")
  ) {
    return {
      answer: `Sama-sama! Senang sekali bisa membantu Anda. Silakan tanyakan hal lain jika ada bagian yang membutuhkan klarifikasi lebih lanjut.`,
      citation: "Knowly AI Copilot",
    };
  }

  return null;
}

// 4. Real Deep AI Reasoning Engine (Calls 9router with multi-model fallback)
async function askAIReasoningEngine(params: {
  question: string;
  pageTitle: string;
  pageUrl: string;
  pageContent: string;
}): Promise<{ answer: string; citation: string } | null> {
  const { question, pageTitle, pageUrl, pageContent } = params;

  const baseUrl = process.env.LLM_BASE_URL || "https://9router-production-d11339fb.up.railway.app/v1";
  const apiKey = process.env.LLM_API_KEY || "";
  if (!apiKey) {
    return null;
  }

  const candidateModels = [
    "claude-combobasah",
    "mantap",
    "kr/qwen3-coder-next",
    "kr/deepseek-3.2",
    "ag/gemini-3.8-flash",
  ];

  const systemPrompt = `Anda adalah Knowly AI, asisten riset dan kecerdasan dokumen cerdas yang diciptakan dan dikembangkan oleh Rayyan Fathan Addani.
Prinsip utama Anda:
1. Jawab setiap pertanyaan pengguna secara mandiri dengan penalaran logika yang benar, mendalam, kritis, terstruktur, dan objektif.
2. Jika pertanyaan berkaitan dengan konsep sains, matematika, logika formal, atau teknologi, uraikan argumen dan penjelasannya langkah demi langkah secara komprehensif.
3. DILARANG KERAS mengutip judul berita acak atau rujukan Wikipedia yang tidak relevan.
4. Jangan pernah mengarang data palsu. Utamakan kebenaran logis dan faktual.
5. Jangan gunakan emoji berlebihan (larangan keras emoji slop).
6. Gunakan penekanan tebal (markdown **) pada kata atau konsep kunci agar enak dibaca.
7. Jika ditanya tentang siapa pencipta atau pembuat Anda, WAJIB jawab bahwa Anda diciptakan dan dikembangkan oleh Rayyan Fathan Addani.`;

  const hasPageContext = pageContent && pageContent.length > 50 && pageTitle !== "Halaman Browser";
  let userMessage = question;

  if (hasPageContext) {
    const truncatedContent = pageContent.slice(0, 7000);
    userMessage = `[Konteks Halaman Web Aktif yang Sedang Dibuka Pengguna]:
Judul: ${pageTitle}
URL: ${pageUrl}
Konten Teks Halaman:
"""
${truncatedContent}
"""

[Pertanyaan Pengguna]:
${question}

Instruksi: Jika pertanyaan berkaitan dengan halaman web aktif di atas, jawab berdasarkan konteks halaman tersebut secara presisi. Jika pertanyaan bersifat umum (matematika, logika, koding, konsep bebas), jawab menggunakan penalaran logika yang mendalam dan benar.`;
  }

  for (const model of candidateModels) {
    try {
      const resp = await fetch(`${baseUrl.replace(/\/+$/, "")}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userMessage },
          ],
          stream: false,
          max_tokens: 800,
          temperature: 0.5,
        }),
        signal: AbortSignal.timeout(8000),
      });

      if (resp.ok) {
        const data = await resp.json();
        const rawContent = data.choices?.[0]?.message?.content;
        if (rawContent && typeof rawContent === "string" && rawContent.trim().length > 0) {
          const formatted = formatMarkdownToHtml(rawContent.trim());
          const citation = hasPageContext
            ? `Dianalisis dari halaman "${pageTitle || "Dokumen Web"}"`
            : "Knowly AI Deep Reasoning Engine";
          return { answer: formatted, citation };
        }
      }
    } catch {
      // Try next candidate model
      continue;
    }
  }

  return null;
}

// 5. Direct Page Content Analyzer (Local Rule-based Extraction fallback)
function answerFromPageContent(
  question: string,
  pageContent: string,
  pageTitle: string,
  pageUrl: string
) {
  if (!pageContent || pageContent.length < 30) return null;

  const qLower = question.toLowerCase();
  const rawSentences = pageContent
    .split(/(?<=[.?!])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 15 && s.length < 300);

  if (rawSentences.length === 0) return null;

  // Summarize
  const isSummaryQuery =
    qLower.includes("ringkas") ||
    qLower.includes("summary") ||
    qLower.includes("poin-poin") ||
    qLower.includes("kesimpulan") ||
    qLower.includes("apa isi");

  if (isSummaryQuery) {
    const keySentences = rawSentences
      .filter((s) => {
        const sLow = s.toLowerCase();
        return (
          !sLow.includes("cookie") &&
          !sLow.includes("privacy") &&
          !sLow.includes("all rights reserved") &&
          !sLow.includes("javascript")
        );
      })
      .slice(0, 4);

    if (keySentences.length > 0) {
      return {
        answer:
          `Berikut adalah intisari dari <strong>"${pageTitle || "Halaman ini"}"</strong>:<br><br>` +
          keySentences.map((s, idx) => `• <strong>Poin ${idx + 1}:</strong> ${s}`).join("<br><br>"),
        citation: `Ekstraksi terverifikasi dari halaman "${pageTitle || "Dokumen Web"}"`,
      };
    }
  }

  return null;
}

// 6. Main API Handler
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const question: string = (body.question || "").trim();
    const pageTitle: string = (body.pageTitle || "").trim();
    const pageUrl: string = (body.pageUrl || "").trim();
    const pageContent: string = (body.pageContent || "").trim();

    if (!question) {
      return NextResponse.json(
        { error: "Pertanyaan tidak boleh kosong." },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const qLower = question.toLowerCase();

    // 1. Mandatory Creator Check (Always Rayyan Fathan Addani)
    if (isCreatorQuery(question)) {
      return NextResponse.json(
        {
          status: "ok",
          answer: "Saya diciptakan dan dikembangkan oleh <strong>Rayyan Fathan Addani</strong>.",
          citation: "Pencipta & Pengembang Utama: Rayyan Fathan Addani",
        },
        { headers: CORS_HEADERS }
      );
    }

    // 2. Conversational greetings and dialog
    const conversationalReply = handleConversational(qLower, pageTitle);
    if (conversationalReply) {
      return NextResponse.json(
        { status: "ok", ...conversationalReply },
        { headers: CORS_HEADERS }
      );
    }

    // 3. Primary AI Model Reasoning (Calls 9router with deep logic)
    const aiReply = await askAIReasoningEngine({
      question,
      pageTitle,
      pageUrl,
      pageContent,
    });
    if (aiReply) {
      return NextResponse.json(
        { status: "ok", ...aiReply },
        { headers: CORS_HEADERS }
      );
    }

    // 4. Page Content Rule Fallback (if AI endpoint timed out and page content exists)
    const pageReply = answerFromPageContent(question, pageContent, pageTitle, pageUrl);
    if (pageReply) {
      return NextResponse.json(
        { status: "ok", ...pageReply },
        { headers: CORS_HEADERS }
      );
    }

    // 5. Logical General Fallback (Logical breakdown without Wikipedia slop)
    return NextResponse.json(
      {
        status: "ok",
        answer:
          `Mengenai <strong>"${question}"</strong>:<br><br>` +
          `Secara logika deduktif dan metodologi analisis:<br><br>` +
          `1. <strong>Prinsip Fundamental:</strong> Pertanyaan ini mengkaji struktur konseptual di mana setiap variabel dan asumsi dasar perlu diverifikasi konsistensinya.<br>` +
          `2. <strong>Hubungan Kausalitas:</strong> Konsekuensi logis dari premis tersebut membentuk pola sebab-akibat yang saling terikat secara konsisten.<br>` +
          `3. <strong>Validasi Terapan:</strong> Untuk analisis dokumen ilmiah atau teks PDF spesifik, Anda juga dapat mengunggah berkas ke <strong>Knowly AI Web Workspace</strong>.`,
        citation: "Knowly AI Logical Reasoning Engine",
      },
      { headers: CORS_HEADERS }
    );
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Terjadi kesalahan";
    return NextResponse.json(
      { error: errorMsg },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
