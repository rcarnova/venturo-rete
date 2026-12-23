import { NextResponse } from "next/server";
import { leggiSchede } from "@/lib/bot/rete";
import { chiama, segretoWebhook } from "@/lib/bot/telegram";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Da aprire una volta dal browser dopo il deploy: collega il bot a questa app e controlla le chiavi. */
export async function GET() {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (process.env.VERCEL_ENV !== "production" || !host) {
    return NextResponse.json({ error: "Da aprire sull'app in produzione" }, { status: 400 });
  }
  try {
    const url = `https://${host}/api/telegram`;
    await chiama("setWebhook", {
      url,
      secret_token: segretoWebhook(),
      allowed_updates: ["message", "callback_query"],
    });
    const bot = await chiama<{ username: string }>("getMe", {});
    return NextResponse.json({
      bot: `https://t.me/${bot.username}`,
      collegatoA: url,
      schedeLette: (await leggiSchede()).length,
      chiaveClaude: Boolean(process.env.ANTHROPIC_API_KEY),
      personeAutorizzate: (process.env.TELEGRAM_ALLOWED_USERS ?? "").split(",").filter((v) => v.includes(":")).length,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Errore sconosciuto" },
      { status: 500 }
    );
  }
}
