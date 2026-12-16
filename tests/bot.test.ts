import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { reply, sampleEntries, toCsv, todayInIndia, type Entry } from "../src/lib/bot.ts";
import { readPinned, Telegram, writePinned } from "../src/lib/telegram.ts";

const today = "2026-12-16"; // a Wednesday
const add = (text: string) => reply(text, [], today).entries.map((e) => [e.label, e.paise / 100, e.category, e.day.slice(8)]);

test("reads spending however it's typed", () => {
  const cases: Record<string, unknown[][]> = {
    "450 petrol": [["Petrol", 450, "travel", "16"]],
    "petrol 450": [["Petrol", 450, "travel", "16"]],
    "₹85 auto": [["Auto", 85, "travel", "16"]],
    "chai 20, samosa 30": [["Chai", 20, "food", "16"], ["Samosa", 30, "food", "16"]],
    "chai 20 and samosa 30": [["Chai", 20, "food", "16"], ["Samosa", 30, "food", "16"]],
    "20 chai,30 samosa": [["Chai", 20, "food", "16"], ["Samosa", 30, "food", "16"]],
    "salt and pepper 40": [["Salt and pepper", 40, "other", "16"]],
    "1.2k cake boxes yesterday": [["Cake boxes", 1200, "stock", "15"]],
    "kal 500 sabzi": [["Sabzi", 500, "food", "15"]],
    "2 chai 40": [["2 chai", 40, "food", "16"]],
    "rice 5kg 400": [["Rice 5kg", 400, "other", "16"]],
    "450 petrol 2 litres": [["Petrol 2 litres", 450, "travel", "16"]],
    "paid 2,300 to Ravi for tiles": [["Ravi for tiles", 2300, "stock", "16"]],
    "spent rs. 99.50 on snacks": [["Snacks", 99.5, "food", "16"]],
    "rent 1,20,000": [["Rent", 120000, "bills", "16"]],
    "1.5 lakh loan": [["Loan", 150000, "bills", "16"]],
    "gift 300 #people": [["Gift", 300, "people", "16"]],
    "200": [["Something", 200, "other", "16"]],
    "3 days ago taxi 250": [["Taxi", 250, "travel", "13"]],
    "flour 980\nbutter 1690": [["Flour", 980, "stock", "16"], ["Butter", 1690, "stock", "16"]],
    "dinner 500/-": [["Dinner", 500, "food", "16"]],
  };
  for (const [text, want] of Object.entries(cases)) assert.deepEqual(add(text), want, text);
});

test("asks when there's no amount, and doesn't add anything", () => {
  for (const text of ["petrol", "", "   ", "what is the meaning of life and everything", "0 chai", "99999999999 gold"]) {
    const r = reply(text, [], today);
    assert.equal(r.entries.length, 0, text);
    assert.doesNotMatch(r.text, /\{/);
  }
  assert.match(reply("petrol", [], today).text, /How much was it/);
});

test("answers questions", () => {
  let list: Entry[] = [];
  for (const [text, day] of [["rent 5000", "2026-12-02"], ["petrol 300", "2026-12-14"], ["petrol 450", today], ["chai 20", today]] as const) list = reply(text, list, day).entries;
  const ask = (q: string) => reply(q, list, today).text;
  assert.match(ask("today"), /^Today: ₹470\./);
  assert.match(ask("how much this week?"), /^This week: ₹770\./);
  assert.match(ask("/month"), /^This month: ₹5,770\.\nBills: ₹5,000\nTravel: ₹750\nFood: ₹20\nThe biggest was Rent/);
  assert.equal(ask("how much on petrol?"), "Petrol, this month: ₹750.");
  assert.equal(ask("travel total today"), "Travel, today: ₹450.");
  assert.equal(ask("aaj kitna kharcha hua"), ask("today"));
  assert.equal(ask("how much did I spend on gold this week?"), "Gold, this week: nothing yet.");
  assert.match(reply("month", [], today).text, /nothing yet/);
});

test("undo takes out the last thing only", () => {
  const list = reply("chai 20, samosa 30", [], today).entries;
  const r = reply("undo", list, today);
  assert.deepEqual(r.entries.map((e) => e.label), ["Chai"]);
  assert.equal(reply("/undo@kahaan_bot", [], today).entries.length, 0);
});

test("the spreadsheet is safe and complete", () => {
  const list = reply('=cmd 20, "big" box 30', [], today).entries;
  const csv = toCsv(list);
  assert.equal(csv.split("\r\n").length, 4);
  assert.doesNotMatch(csv, /^=/m);
  assert.equal(reply("export", list, today).file, csv);
});

test("the pinned list survives a round trip, and folds when it's full", () => {
  const list = sampleEntries(today).filter((e) => e.day.startsWith("2026-12"));
  assert.deepEqual(readPinned(writePinned(list, today), today), list);
  assert.equal(readPinned(writePinned(list, today), "2027-01-02"), undefined, "a new month starts a new list");
  assert.equal(readPinned("Someone's own pinned message", today), undefined);
  const many = Array.from({ length: 400 }, (_, i): Entry => ({ day: today, paise: 100 + i, label: `Thing number ${i}`, category: i % 2 ? "food" : "travel" }));
  const text = writePinned(many, today);
  assert.ok(text.length <= 3900);
  const back = readPinned(text, today)!;
  const total = (l: Entry[]) => l.reduce((n, e) => n + e.paise, 0);
  assert.equal(total(back), total(many));
  assert.equal(back.at(-1)!.label, "Thing number 399");
  assert.equal(back.reduce((n, e) => n + (e.count ?? 1), 0), 400);
});

test("a label can't break the list", () => {
  const list = reply("a | 5 | Food | b 30", [], today).entries;
  assert.deepEqual(readPinned(writePinned(list, today), today), list);
});

test("works through Telegram, start to finish", async (t) => {
  const messages: { message_id: number; text: string }[] = [];
  let pinned: number | undefined;
  const files: string[] = [];
  let broken = false;
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (d) => (body += d)).on("end", () => {
      const method = req.url!.split("/").at(-1)!;
      const send = (result: unknown, ok = true) => res.end(JSON.stringify(ok ? { ok, result } : { ok, description: "Bad Request" }));
      if (broken) return send(null, false);
      if (method === "sendDocument") return send(files.push(body));
      const data = JSON.parse(body);
      if (method === "getChat") return send({ pinned_message: messages.find((m) => m.message_id === pinned) });
      if (method === "sendMessage") return send(messages[messages.push({ message_id: messages.length + 1, text: data.text }) - 1]);
      if (method === "editMessageText") return send(Object.assign(messages.find((m) => m.message_id === data.message_id)!, { text: data.text }));
      if (method === "pinChatMessage") return send(!!(pinned = data.message_id));
      send(null, false);
    });
  }).listen(0);
  t.after(() => server.close());
  const bot = new Telegram("123:secret", `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  const say = async (text: string, type = "private") => {
    await bot.handle({ message: { message_id: 1, text, chat: { id: 7, type } } }, today);
    return messages.at(-1)!.text;
  };

  assert.match(await say("/start"), /^Hello/);
  assert.equal(pinned, undefined, "nothing is pinned until there's something to keep");
  assert.match(await say("450 petrol"), /^Got it: Petrol/);
  assert.match(messages.find((m) => m.message_id === pinned)!.text, /2026-12-16 \| 450 \| Travel \| Petrol/);
  await say("chai 20");
  assert.match(await say("today"), /^Today: ₹470/);
  assert.match(await say("undo"), /Took out Chai/);
  assert.match(await say("today"), /^Today: ₹450/);
  await say("undo");
  assert.match(await say("today"), /nothing yet/);
  await say("rent 100");
  await bot.handle({ message: { message_id: 1, text: "export", chat: { id: 7, type: "private" } } }, today);
  assert.match(files[0], /2026-12-16,Rent,Bills,100/);
  const before = messages.length;
  await say("500 chatting in a group", "group");
  assert.equal(messages.length, before, "stays quiet in groups");
  broken = true;
  await assert.rejects(say("chai 10"), (e: Error) => !e.message.includes("secret"));
});

test("follows India's day", () => {
  assert.equal(todayInIndia(new Date("2026-12-16T19:00:00Z")), "2026-12-17");
});
