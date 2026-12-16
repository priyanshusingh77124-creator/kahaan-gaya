import { site, type Category } from "../data/site.ts";

/** Amounts are whole paise, so nothing is lost to rounding. `count` is set when older entries were squashed into one. */
export type Entry = { day: string; paise: number; label: string; category: Category; count?: number };
export type Reply = { text: string; entries: Entry[]; /** Set when the bot should also send a file */ file?: string };

const { bot, categories } = site;
const kinds = Object.keys(categories) as Category[];

export const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (all, key: string) => String(values[key] ?? all));
export const rupees = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

/* Days are YYYY-MM-DD text on India's calendar */
export const todayInIndia = (date = new Date()) => new Date(date.getTime() + 330 * 60_000).toISOString().slice(0, 10);
export const daysBefore = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);
export const showDay = (day: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short" }).format(new Date(`${day}T00:00:00Z`));
export const showMonth = (day: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long", year: "numeric" }).format(new Date(`${day}T00:00:00Z`));
/** Weeks start on Monday */
const weekStart = (day: string) => daysBefore(day, (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7);

const sum = (entries: Entry[]) => entries.reduce((n, e) => n + e.paise, 0);
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* Reading what was typed -------------------------------------------------- */
const number = /(₹|\brs\.?|\binr)?\s*(?<![\p{L}\d.,])(\d+(?:,\d+)*(?:\.\d+)?)\s*(k|lakhs?|lacs?|l|hazaa?r)?(?![\d.,]*\d)(\s*(?:\/-|rs\.?|rupees?|rupaye|bucks))?(?!\p{L})/giu;
/** 5kg, 2 litres, 10 pcs: a quantity, not a price */
const unit = /^\s*(kgs?|kilos?|g|gm|gms|grams?|ml|litres?|liters?|ltr|pcs?|pieces?|pack|packs|packets?|dozen|x|km|kms|hrs?|hours?|days?|log|people)\b/iu;
const filler = /^(?:i\s+)?(?:(?:spent|paid|gave|bought|for|on|to|of|the|a|an|and|at|in|diya|diye|kharcha|kharche|hua|mein|me|ka|ke|ki|liye)\s+)+|\s+(?:for|on|to|of|the|and|at|in|diya|diye|mein|me|ka|ke|ki|liye|hua)$/giu;

type Amount = { paise: number; start: number; end: number };

function findAmount(text: string): Amount | undefined {
  const found = [...text.matchAll(number)].flatMap((m) => {
    const [all, sign, digits, big = "", after] = m;
    const end = m.index + all.length;
    // "2 l milk" is litres and "2l" could be either, so lakhs need the whole word
    if (/^l$/i.test(big) || (!sign && !after && unit.test(text.slice(m.index + all.length - big.length)))) return [];
    const times = /^k$|^haz/i.test(big) ? 1000 : /^la/i.test(big) ? 100_000 : 1;
    const paise = Math.round(Number(digits.replace(/,/g, "")) * times * 100);
    return paise > 0 ? [{ paise, start: m.index, end, sure: !!(sign || after || big) }] : [];
  });
  // "2 chai 40": the price is the marked number, or else the last one, unless the message starts with it
  return found.find((f) => f.sure) ?? (found.length > 1 && found[0].start === 0 && found[0].paise > found.at(-1)!.paise ? found[0] : found.at(-1));
}

const wordsOf = (text: string) => text.toLowerCase().split(/[^\p{L}\p{M}]+/u).filter(Boolean);
const singular = (w: string) => (w.length > 3 ? w.replace(/(?<!s)s$/, "") : w);

export function guessKind(label: string): Category {
  const said = wordsOf(label).map(singular);
  let best: Category = "other";
  let most = 0;
  for (const kind of kinds) {
    const known = new Set(wordsOf(`${categories[kind].words} ${categories[kind].name}`).map(singular));
    const n = said.filter((w) => known.has(w)).length;
    if (n > most) [best, most] = [kind, n];
  }
  return best;
}

function findDay(text: string, today: string): { day: string; rest: string } {
  const back = /\b(\d{1,2})\s+days?\s+ago\b/i.exec(text);
  if (back) return { day: daysBefore(today, Number(back[1])), rest: text.replace(back[0], " ") };
  // "kal" is yesterday or tomorrow, but money that's spent is in the past
  for (const [pattern, n] of [[/\b(day before yesterday|parso[n]?)\b/i, 2], [/\b(yesterday|kal)\b/i, 1], [/\b(today|aaj)\b/i, 0]] as const) {
    if (pattern.test(text)) return { day: daysBefore(today, n), rest: text.replace(pattern, " ") };
  }
  return { day: today, rest: text };
}

/** One thing that was bought, or nothing if there's no amount in it */
function readEntry(part: string, day: string): Entry | undefined {
  const tag = /#(\p{L}+)/u.exec(part)?.[1].toLowerCase();
  const text = part.replace(/#\p{L}+/gu, " ").trim();
  const amount = findAmount(text);
  if (!amount) return undefined;
  let label = `${text.slice(0, amount.start)} ${text.slice(amount.end)}`.replace(/[|\r\n]+/g, " ").replace(/\s+/g, " ").replace(/^[\s,.:;=-]+|[\s,.:;=-]+$/g, "");
  for (let before = ""; before !== label; ) {
    before = label;
    label = ` ${label} `.trim().replace(filler, "").trim();
  }
  const kind = tag && kinds.find((k) => singular(k) === singular(tag));
  return { day, paise: amount.paise, label: capital(label.slice(0, 60)) || bot.label, category: kind || guessKind(label) };
}

/** Splits "chai 20, samosa 30" and "chai 20 and samosa 30", but not "2,300" or "salt and pepper 40" */
function splitParts(text: string): string[] {
  const parts = text.split(/\r?\n|;|,(?!\d)|,(?=\d+\s+\p{L})(?<!\d,)|\+/u).map((p) => p.trim()).filter(Boolean);
  return parts.flatMap((p) => {
    const halves = p.split(/\s+(?:and|aur|&)\s+/i);
    return halves.length > 1 && halves.every((h) => findAmount(h)) ? halves : [p];
  });
}

/* Answering ---------------------------------------------------------------- */
type When = keyof typeof bot.when;
const inRange = (when: When, today: string) => (e: Entry) =>
  when === "today" ? e.day === today : when === "yesterday" ? e.day === daysBefore(today, 1) : when === "week" ? e.day >= weekStart(today) && e.day <= today : e.day.slice(0, 7) === today.slice(0, 7);

function summary(when: When, entries: Entry[], today: string): string {
  const chosen = entries.filter(inRange(when, today));
  const name = bot.when[when];
  if (!chosen.length) return fill(bot.nothing, { when: name });
  const lines = kinds
    .map((k) => ({ k, paise: sum(chosen.filter((e) => e.category === k)) }))
    .filter((l) => l.paise)
    .sort((a, b) => b.paise - a.paise)
    .map((l) => fill(bot.line, { name: categories[l.k].name, amount: rupees(l.paise) }));
  const single = chosen.filter((e) => !e.count);
  const top = single.reduce<Entry | undefined>((a, b) => (!a || b.paise > a.paise ? b : a), undefined);
  return [fill(bot.total, { when: name, amount: rupees(sum(chosen)) }), ...(lines.length > 1 ? lines : []), ...(top && single.length > 2 ? [fill(bot.biggest, { label: top.label, amount: rupees(top.paise) })] : [])].join("\n");
}

function whenIn(text: string): When | undefined {
  if (/\b(yesterday|kal)\b/.test(text)) return "yesterday";
  if (/\b(today|aaj)\b/.test(text)) return "today";
  if (/\b(week|hafte|hafta)\b/.test(text)) return "week";
  if (/\b(month|mahine|mahina)\b/.test(text)) return "month";
  return undefined;
}

const csvCell = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : /^[=@+-]/.test(s) ? `'${s}` : s);
export const toCsv = (entries: Entry[]) =>
  `﻿${[bot.csv, ...entries.map((e) => [e.day, e.label, categories[e.category].name, String(e.paise / 100)])].map((r) => r.map(csvCell).join(",")).join("\r\n")}\r\n`;

/** The whole bot: what was typed and the list so far go in, the answer and the new list come out. */
export function reply(message: string, entries: Entry[], today: string): Reply {
  const text = message.trim().slice(0, 1000);
  const low = text.toLowerCase().replace(/^\/(\w+)(@\w+)?/, "$1").replace(/[?!.]+$/, "").trim();
  const same = (words: string): Reply => ({ text: words, entries });

  if (!low) return same(bot.unclear);
  if (/^(start|hi|hello|hey|namaste)$/.test(low)) return same(bot.hello);
  if (/^(help|menu)$/.test(low)) return same(bot.help);
  if (/^(undo|delete|remove|galat|hatao|oops)( (last|that|it))?$/.test(low)) {
    const last = entries.findLastIndex((e) => !e.count);
    if (last < 0) return same(bot.nothingToUndo);
    return { text: fill(bot.undone, { label: entries[last].label, amount: rupees(entries[last].paise) }), entries: entries.filter((_, i) => i !== last) };
  }
  if (/^(export|excel|csv|download|spreadsheet)$/.test(low)) return entries.length ? { text: bot.exported, entries, file: toCsv(entries) } : same(fill(bot.nothing, { when: bot.when.month }));

  const asks = /\b(how much|kitna|kitne|kitni|total|spent on|summary|hisaab|hisab)\b/.test(low);
  if (asks || /^(today|yesterday|week|month|aaj|this week|this month)$/.test(low)) {
    const when = whenIn(low) ?? "month";
    const topic = asks ? low.replace(/\b(how much|did|have|has|i|we|is|was|my|kitna|kitne|kitni|total|spent|spend|spending|summary|hisaab|hisab|kharcha|kharch|hua|gaya|pe|par|mein|me|ka|ke|ki|on|for|in|the|this|so|far|yesterday|kal|today|aaj|week|hafte|hafta|month|mahine|mahina|is)\b/g, " ").replace(/\s+/g, " ").trim() : "";
    if (!topic) return same(summary(when, entries, today));
    const kind = kinds.find((k) => singular(k) === singular(topic));
    const wanted = wordsOf(topic).map(singular);
    const chosen = entries.filter(inRange(when, today)).filter((e) => (kind ? e.category === kind : wanted.every((w) => wordsOf(e.label).map(singular).includes(w))));
    const what = kind ? categories[kind].name : capital(topic);
    const at = bot.when[when].toLowerCase();
    return same(chosen.length ? fill(bot.totalFor, { what, when: at, amount: rupees(sum(chosen)) }) : fill(bot.nothingFor, { what, when: at }));
  }

  const { day, rest } = findDay(text, today);
  const read = splitParts(rest).map((p) => readEntry(p, day));
  const added = read.filter((e) => e !== undefined);
  if (!added.length) return same(/^[\p{L}\p{M}\s]{2,40}$/u.test(text) && text.split(/\s+/).length <= 4 ? fill(bot.noAmount, { example: low }) : bot.unclear);
  if (added.some((e) => e.paise > 1_000_000_000)) return same(bot.tooBig);

  const next = [...entries, ...added];
  const show = (e: Entry) => ({ label: e.label, amount: rupees(e.paise), category: categories[e.category].name, day: showDay(e.day) });
  const lines = added.length === 1 ? [fill(day === today ? bot.added : bot.addedOn, show(added[0]))] : [fill(bot.addedMany, { n: added.length, amount: rupees(sum(added)) }), ...added.map((e) => fill(bot.addedLine, show(e)))];
  if (day === today) lines.push(fill(bot.soFar, { amount: rupees(sum(next.filter((e) => e.day === today))) }));
  return { text: lines.join("\n"), entries: next };
}

/** Early in the month the older ones move up to the 1st, so there is always a month to look at */
export const sampleEntries = (today: string): Entry[] =>
  site.sample.flatMap(([ago, typed]) => reply(typed, [], daysBefore(today, Math.min(ago, Number(today.slice(8)) - 1))).entries);
