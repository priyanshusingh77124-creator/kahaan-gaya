import { timingSafeEqual } from "node:crypto";
import { site } from "@/data/site";
import { secretFor } from "@/lib/secret";
import { Telegram, type Update } from "@/lib/telegram";

/** Telegram sends every message here once the bot is switched on (see README). */
export async function POST(request: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return new Response("The bot is switched off", { status: 503 });

  const given = Buffer.from(request.headers.get("x-telegram-bot-api-secret-token") ?? "");
  const wanted = Buffer.from(secretFor(token));
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) return new Response("Not allowed", { status: 401 });

  const update = (await request.json().catch(() => null)) as Update | null;
  if (!update) return new Response("Bad request", { status: 400 });

  const bot = new Telegram(token);
  try {
    await bot.handle(update);
  } catch (error) {
    console.error(error instanceof Error ? error.message : "unknown error");
    if (update.message) await bot.call("sendMessage", { chat_id: update.message.chat.id, text: site.bot.failed }).catch(() => {});
  }
  // Always "ok": otherwise Telegram sends the same message again and it could be added twice
  return new Response("ok");
}
