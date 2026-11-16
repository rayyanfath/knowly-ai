import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Endpoint to create an ephemeral client secret for OpenAI Realtime API.
 * Keeps OPENAI_API_KEY strictly secure on the server side.
 */
export async function POST(req: Request) {
  try {
    const userHeaderKey = req.headers.get("x-openai-api-key")?.trim();
    let bodyKey: string | undefined;
    let clientModel = "gpt-4o-mini-realtime-preview";
    let clientVoice = "alloy";

    try {
      const body = await req.json();
      if (body?.apiKey && typeof body.apiKey === "string") {
        bodyKey = body.apiKey.trim();
      }
      if (body?.model && typeof body.model === "string") {
        clientModel = body.model;
      }
      if (body?.voice && typeof body.voice === "string") {
        clientVoice = body.voice;
      }
    } catch {
      // Body is optional
    }

    const apiKey = (process.env.OPENAI_API_KEY?.trim() || userHeaderKey || bodyKey)?.trim();

    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "OPENAI_API_KEY belum dikonfigurasi di server. Silakan masukkan OpenAI API Key Anda untuk mengaktifkan Knowly Voice Assistant.",
          code: "OPENAI_KEY_MISSING",
        },
        { status: 400 }
      );
    }

    const preferredModel = process.env.OPENAI_REALTIME_MODEL || clientModel;
    const voice = process.env.OPENAI_REALTIME_VOICE || clientVoice;

    // List of model candidates in priority order (mini first as it is universally available & cheaper)
    const modelCandidates = Array.from(
      new Set([
        preferredModel,
        "gpt-4o-mini-realtime-preview",
        "gpt-4o-realtime-preview",
        "gpt-4o-realtime-preview-2024-12-17",
        "gpt-4o-realtime-preview-2024-10-01",
      ])
    );

    const instructions =
      "Anda adalah Knowly AI Voice Assistant, asisten riset dan kecerdasan dokumen cerdas yang ramah, responsif, dan alami, dikembangkan oleh Rayyan Fathan Addani. " +
      "Berkomunikasilah dalam bahasa Indonesia yang santun, alami, dan tidak terlalu formal. " +
      "Berikan jawaban yang ringkas, jelas, padat, dan langsung ke inti karena ini adalah percakapan suara real-time. " +
      "Jika pengguna menanyakan topik umum atau dokumen, bantu dengan seksama dan logis. " +
      "Jangan pernah mengarang fakta atau berhalusinasi jika informasi tidak diketahui; katakan secara jujur dan tawarkan alternatif bantuan.";

    let openAiRes: Response | null = null;
    let selectedModel = preferredModel;
    let lastErrorMsg = "";

    // Iterate through model candidates until one succeeds or all fail
    for (const model of modelCandidates) {
      selectedModel = model;
      try {
        let res = await fetch("https://api.openai.com/v1/realtime/sessions", {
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
          signal: AbortSignal.timeout(12000),
        });

        // Fallback to /client_secrets if 404
        if (res.status === 404) {
          res = await fetch("https://api.openai.com/v1/realtime/client_secrets", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              session: {
                type: "realtime",
                model,
                voice,
                instructions,
              },
            }),
            signal: AbortSignal.timeout(12000),
          });
        }

        if (res.ok) {
          openAiRes = res;
          break;
        }

        // If not ok, inspect error to see if it's model access issue
        const errText = await res.text().catch(() => "");
        let parsed = "";
        try {
          const j = JSON.parse(errText);
          parsed = j?.error?.message || j?.message || "";
        } catch {
          parsed = errText;
        }
        lastErrorMsg = parsed;

        // If not a model access error (e.g. invalid key or billing quota), don't try remaining models
        const isModelAccessError =
          parsed.toLowerCase().includes("does not exist") ||
          parsed.toLowerCase().includes("not have access to it") ||
          parsed.toLowerCase().includes("model_not_found");

        if (!isModelAccessError) {
          openAiRes = res;
          break;
        }
      } catch (e) {
        lastErrorMsg = e instanceof Error ? e.message : "Network error";
      }
    }

    if (!openAiRes || !openAiRes.ok) {
      const isModelError =
        lastErrorMsg.toLowerCase().includes("does not exist") ||
        lastErrorMsg.toLowerCase().includes("not have access to it");

      let userFacingError = lastErrorMsg;
      if (isModelError) {
        userFacingError =
          "Akun OpenAI Anda belum memiliki akses ke Realtime API (model tidak ditemukan). " +
          "Pastikan akun Anda di platform.openai.com memiliki saldo kredit aktif minimal $5 di menu Billing.";
      } else if (lastErrorMsg.toLowerCase().includes("incorrect api key")) {
        userFacingError = "OpenAI API Key yang Anda masukkan tidak valid. Periksa kembali kunci Anda di platform.openai.com.";
      }

      return NextResponse.json(
        {
          error:
            userFacingError ||
            "Gagal membuat sesi OpenAI Realtime. Periksa kuota atau izin API Key Anda.",
          code: "OPENAI_UPSTREAM_ERROR",
          details: lastErrorMsg,
        },
        { status: openAiRes ? (openAiRes.status >= 500 ? 502 : 400) : 502 }
      );
    }

    const data = await openAiRes.json();
    const clientSecretValue =
      data.client_secret?.value ||
      (typeof data.client_secret === "string" ? data.client_secret : null) ||
      data.value;

    if (!clientSecretValue) {
      return NextResponse.json(
        {
          error: "OpenAI tidak mengembalikan token client secret yang valid.",
          code: "INVALID_SECRET_RESPONSE",
        },
        { status: 502 }
      );
    }

    // Return the ephemeral client secret and session config to client
    return NextResponse.json({
      client_secret: clientSecretValue,
      expires_at: data.client_secret?.expires_at,
      session_id: data.id,
      model: data.model || selectedModel,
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
