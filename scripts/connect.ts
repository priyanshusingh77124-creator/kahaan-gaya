/** Points Telegram at the published bot. Run once: node --env-file=.env.local scripts/connect.ts */
import { site } from "../src/data/site.ts";
import { secretFor } from "../src/lib/secret.ts";
import { Telegram } from "../src/lib/telegram.ts";

const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) throw new Error("Put TELEGRAM_BOT_TOKEN in .env.local first");
const bot = new Telegram(token);
await bot.call("setWebhook", {
  url: `${site.url}/api/telegram`,
  secret_token: secretFor(token),
  allowed_updates: ["message"],
  // One at a time, so two quick messages can't overwrite each other's change to the pinned list
  max_connections: 1,
});
await bot.call("setMyCommands", {
  commands: [
    { command: "today", description: "What you've spent today" },
    { command: "week", description: "This week" },
    { command: "month", description: "This month, by kind" },
    { command: "undo", description: "Take out the last one" },
    { command: "export", description: "Get a spreadsheet" },
    { command: "help", description: "What you can type" },
  ],
});
const me = await bot.call<{ username: string }>("getMe", {});
console.log(`Connected. Try it: https://t.me/${me.username}\nPut "${me.username}" in "telegram" in src/data/site.ts to show the button on the page.`);
