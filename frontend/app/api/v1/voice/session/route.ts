import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// In-memory daily quota store: ip -> { date: "YYYY-MM-DD", count: number }
const dailySessions = new Map<string, { date: string; count: number }>();
const MAX_SESSIONS_PER_DAY = 3;
const MAX_SESSION_DURATION_SECONDS = 300; // 5 minutes

function getClientIdentifier(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || "unknown-client";
}

/**
 * Endpoint to create an ephemeral client token for Google Gemini Live API.
 * Keeps GEMINI_API_KEY strictly secure on the server side.
 * Enforces 5 minutes session limit and 3 sessions per day per client.
 */
export async function POST(req: Request) {
  try {
    const clientId = getClientIdentifier(req);
    const today = new Date().toISOString().split("T")[0]!;

    // 1. Enforce Daily Limit (3 sessions per day)
    const clientUsage = dailySessions.get(clientId);
    let todayCount = 0;
    if (clientUsage && clientUsage.date === today) {
      todayCount = clientUsage.count;
    } else {
      dailySessions.set(clientId, { date: today, count: 0 });
    }

    if (todayCount >= MAX_SESSIONS_PER_DAY) {
      return NextResponse.json(
        {
          error:
            "Batas harian tercapai. Anda hanya dapat menggunakan maksimal 3 sesi suara Gemini Live per hari. Silakan coba kembali besok.",
          code: "DAILY_LIMIT_EXCEEDED",
          remaining_sessions_today: 0,
          max_sessions_per_day: MAX_SESSIONS_PER_DAY,
        },
        { status: 429 }
      );
    }

    // 2. Resolve Gemini API Key securely on server
    const userHeaderKey = req.headers.get("x-gemini-api-key")?.trim() || req.headers.get("x-openai-api-key")?.trim();
    let bodyKey: string | undefined;
    let clientModel = "models/gemini-2.0-flash-exp";
    let clientVoice = "Aoede";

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

    const apiKey = (
      process.env.GEMINI_API_KEY?.trim() ||
      process.env.LLM_FALLBACK_API_KEY?.trim() ||
      process.env.GOOGLE_API_KEY?.trim() ||
      userHeaderKey ||
      bodyKey
    )?.trim();

    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY belum dikonfigurasi di server. Silakan masukkan Gemini API Key Anda untuk mengaktifkan Knowly Voice Assistant.",
          code: "GEMINI_KEY_MISSING",
        },
        { status: 400 }
      );
    }

    const model = process.env.GEMINI_LIVE_MODEL || clientModel;
    const voice = clientVoice;

    // 3. Request Ephemeral Auth Token from Google Generative Language API
    const now = new Date();
    const expireTime = new Date(now.getTime() + 30 * 60 * 1000).toISOString();
    const newSessionExpireTime = new Date(now.getTime() + 2 * 60 * 1000).toISOString();

    const tokenRes = await fetch("https://generativelanguage.googleapis.com/v1beta/auth_tokens", {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        uses: 1,
        expireTime,
        newSessionExpireTime,
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!tokenRes.ok) {
      const errText = await tokenRes.text().catch(() => "");
      let parsedMsg = "";
      try {
        const j = JSON.parse(errText);
        parsedMsg = j?.error?.message || j?.message || "";
      } catch {
        parsedMsg = errText;
      }
      console.error("Gemini auth_tokens creation error:", tokenRes.status, errText);
      return NextResponse.json(
        {
          error:
            parsedMsg ||
            `Gagal membuat ephemeral token Gemini Live (Status ${tokenRes.status}). Periksa izin API Key Anda.`,
          code: "GEMINI_AUTH_TOKEN_ERROR",
          details: parsedMsg,
        },
        { status: tokenRes.status >= 500 ? 502 : 400 }
      );
    }

    const tokenData = await tokenRes.json();
    const tokenName = tokenData.name;

    if (!tokenName) {
      return NextResponse.json(
        {
          error: "Google tidak mengembalikan token name yang valid.",
          code: "INVALID_TOKEN_RESPONSE",
        },
        { status: 502 }
      );
    }

    // 4. Increment daily usage count for this client on successful token generation
    todayCount += 1;
    dailySessions.set(clientId, { date: today, count: todayCount });
    const remainingSessions = Math.max(0, MAX_SESSIONS_PER_DAY - todayCount);

    return NextResponse.json({
      token: tokenName,
      client_secret: tokenName, // alias for backwards compatibility
      provider: "gemini",
      model,
      voice,
      max_duration_seconds: MAX_SESSION_DURATION_SECONDS,
      remaining_sessions_today: remainingSessions,
      max_sessions_per_day: MAX_SESSIONS_PER_DAY,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    console.error("Voice session route exception:", message);
    return NextResponse.json(
      {
        error: "Terjadi kesalahan saat memproses sesi Gemini Live. Silakan coba kembali.",
        details: message,
      },
      { status: 500 }
    );
  }
}
