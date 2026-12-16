import { site, type Category } from "../data/site.ts";
import { fill, reply, showMonth, todayInIndia, type Entry } from "./bot.ts";

/**
 * The bot has no database. Each month's list is a message the bot sends to the chat and pins there.
 * One line per entry: 2026-12-16 | 450 | Travel | Petrol
 */
const { bot, categories } = site;
/** Telegram allows 4,096 characters in a message */
const MAX = 3900;
const kindByName = new Map((Object.keys(categories) as Category[]).map((k) => [categories[k].name, k]));

export function writePinned(entries: Entry[], month: string): string {
  let list = entries;
  const draw = () =>
    [fill(bot.pinned, { month: showMonth(month) }), bot.pinnedHelp, "", ...list.map((e) => `${e.day} | ${e.paise / 100} | ${categories[e.category].name}${e.count ? ` x${e.count}` : ""} | ${e.label}`)].join("\n");
  // When it's nearly full, fold the oldest two of one kind into a single line. Totals stay right.
  while (draw().length > MAX) {
    const at = list.findIndex((e, i) => list.slice(i + 1).some((o) => o.category === e.category));
    if (at < 0) break;
    const next = list.findIndex((o, i) => i > at && o.category === list[at].category);
    const count = (list[at].count ?? 1) + (list[next].count ?? 1);
    const folded: Entry = { day: list[next].day, paise: list[at].paise + list[next].paise, label: fill(bot.squashed, { n: count }), category: list[at].category, count };
    list = list.flatMap((e, i) => (i === at ? [folded] : i === next ? [] : [e]));
  }
  return draw();
}

export function readPinned(text: string | undefined, month: string): Entry[] | undefined {
  if (!text?.startsWith(fill(bot.pinned, { month: showMonth(month) }))) return undefined;
  return text.split("\n").flatMap((line): Entry[] => {
    const m = /^(\d{4}-\d\d-\d\d) \| (\d+(?:\.\d+)?) \| (\p{L}+)(?: x(\d+))? \| (.+)$/u.exec(line);
    const category = m && kindByName.get(m[3]);
    return m && category ? [{ day: m[1], paise: Math.round(Number(m[2]) * 100), category, label: m[5], ...(m[4] && { count: Number(m[4]) }) }] : [];
  });
}

type Message = { message_id: number; text?: string; from?: { is_bot?: boolean } };
export type Update = { message?: Message & { chat: { id: number; type: string } } };

export class Telegram {
  private readonly base: string;
  constructor(token: string, server = "https://api.telegram.org") {
    this.base = `${server}/bot${token}`;
  }

  async call<T>(method: string, body: Record<string, unknown> | FormData): Promise<T> {
    const form = body instanceof FormData;
    const response = await fetch(`${this.base}/${method}`, {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      ...(form ? { body } : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
    });
    const data = (await response.json()) as { ok: boolean; result: T; description?: string };
    // Never put the address in an error: it has the bot's password in it
    if (!data.ok) throw new Error(`${method}: ${data.description ?? response.status}`);
    return data.result;
  }

  /** Reads the list, works out the answer, saves the list, then answers. Saving comes first so "Got it" is always true. */
  async handle(update: Update, today = todayInIndia()): Promise<void> {
    const message = update.message;
    if (!message?.text || message.from?.is_bot) return;
    const chat_id = message.chat.id;
    // In groups, only speak when spoken to with a command
    if (message.chat.type !== "private" && !message.text.startsWith("/")) return;

    const chat = await this.call<{ pinned_message?: Message }>("getChat", { chat_id });
    const saved = readPinned(chat.pinned_message?.text, today);
    const before = saved ?? [];
    const answer = reply(message.text, before, today);

    if (answer.entries !== before) {
      const text = writePinned(answer.entries, today);
      if (saved) {
        if (text !== chat.pinned_message!.text) await this.call("editMessageText", { chat_id, message_id: chat.pinned_message!.message_id, text });
      } else {
        const sent = await this.call<Message>("sendMessage", { chat_id, text, disable_notification: true });
        await this.call("pinChatMessage", { chat_id, message_id: sent.message_id, disable_notification: true });
      }
    }
    if (answer.file) {
      const form = new FormData();
      form.set("chat_id", String(chat_id));
      form.set("caption", answer.text);
      form.set("document", new Blob([answer.file], { type: "text/csv" }), site.chat.fileName);
      await this.call("sendDocument", form);
    } else await this.call("sendMessage", { chat_id, text: answer.text });
  }
}
