import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  const hasWhatsapp = Boolean(process.env.WHATSAPP_TOKEN || true);
  const hasTelegram = Boolean(process.env.TELEGRAM_BOT_TOKEN);

  return NextResponse.json({
    status: "online",
    telegram: {
      configured: hasTelegram,
      webhook_path: "/api/v1/bots/telegram/webhook",
    },
    whatsapp: {
      configured: hasWhatsapp,
      webhook_path: "/api/v1/bots/whatsapp/webhook",
    },
  });
}
