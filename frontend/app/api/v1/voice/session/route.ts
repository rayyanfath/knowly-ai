import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Endpoint to create an ephemeral client secret for OpenAI Realtime API.
 * Keeps OPENAI_API_KEY strictly secure on the server side.
 */
export async function POST(req: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY?.trim();

    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "OPENAI_API_KEY belum dikonfigurasi di server. Silakan tambahkan OPENAI_API_KEY pada environment variable atau file .env untuk mengaktifkan Knowly AI Voice Assistant.",
          code: "OPENAI_KEY_MISSING",
        },
        { status: 400 }
      );
    }

    // Optional client customization passed in body
    let clientModel = "gpt-4o-realtime-preview-2024-12-17";
    let clientVoice = "alloy";
    try {
      const body = await req.json();
      if (body?.model && typeof body.model === "string") {
        clientModel = body.model;
      }
      if (body?.voice && typeof body.voice === "string") {
        clientVoice = body.voice;
      }
    } catch {
      // Body is optional
    }

    const model = process.env.OPENAI_REALTIME_MODEL || clientModel;
    const voice = process.env.OPENAI_REALTIME_VOICE || clientVoice;

    const instructions =
      "Anda adalah Knowly AI Voice Assistant, asisten riset dan kecerdasan dokumen cerdas yang ramah, responsif, dan alami, dikembangkan oleh Rayyan Fathan Addani. " +
      "Berkomunikasilah dalam bahasa Indonesia yang santun, alami, dan tidak terlalu formal. " +
      "Berikan jawaban yang ringkas, jelas, padat, dan langsung ke inti karena ini adalah percakapan suara real-time. " +
      "Jika pengguna menanyakan topik umum atau dokumen, bantu dengan seksama dan logis. " +
      "Jangan pernah mengarang fakta atau berhalusinasi jika informasi tidak diketahui; katakan secara jujur dan tawarkan alternatif bantuan.";

    const openAiRes = await fetch("https://api.openai.com/v1/realtime/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        voice,
        modalities: ["audio", "text"],
        instructions,
        input_audio_transcription: {
          model: "whisper-1",
        },
        turn_detection: {
          type: "server_vad",
          threshold: 0.5,
          prefix_padding_ms: 300,
          silence_duration_ms: 500,
        },
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!openAiRes.ok) {
      const errText = await openAiRes.text().catch(() => "Unknown error");
      console.error("OpenAI Realtime session error:", openAiRes.status, errText);
      return NextResponse.json(
        {
          error: `Gagal membuat sesi OpenAI Realtime (Status ${openAiRes.status}). Periksa kuota atau izin API Key Anda.`,
          code: "OPENAI_UPSTREAM_ERROR",
        },
        { status: openAiRes.status >= 500 ? 502 : 400 }
      );
    }

    const data = await openAiRes.json();

    // Return the ephemeral client secret and session config to client
    return NextResponse.json({
      client_secret: data.client_secret?.value,
      expires_at: data.client_secret?.expires_at,
      session_id: data.id,
      model: data.model || model,
      voice: data.voice || voice,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    console.error("Voice session route exception:", message);
    return NextResponse.json(
      {
        error: "Terjadi kesalahan saat memproses sesi suara. Silakan coba kembali.",
        details: message,
      },
      { status: 500 }
    );
  }
}
