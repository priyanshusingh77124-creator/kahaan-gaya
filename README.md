# Kahaan Gaya

An expense bot you text like a friend. "450 petrol" and it's written down. A portfolio demo by [HeadScratch](https://headscratch.vercel.app). The sample spending is made up.

**Live:** https://kahaan-gaya.vercel.app

- Reads "450 petrol", "chai 20, samosa 30", "1.2k boxes yesterday" and "kal 500 sabzi"
- Sorts each one into stock, travel, food, bills, people or other
- Answers "how much on petrol?", "today", "week" and "month"
- Takes out the last one with "undo", and gives you a spreadsheet with "export"
- Runs on the web page and in Telegram with the same code

Opening it with `?plain` hides the link to the portfolio, for freelance sites that don't allow contact links.

## Run it

```
npm install
npm run dev
npm test
```

## Switch on the Telegram bot

1. In Telegram, message [@BotFather](https://t.me/BotFather), send `/newbot`, and copy the token it gives you. Treat it like a password.
2. Add it to Vercel: `npx vercel env add TELEGRAM_BOT_TOKEN production`
3. Publish: `npx vercel deploy --prod`
4. Put `TELEGRAM_BOT_TOKEN=...` in `.env.local` (git ignores it) and run `node --env-file=.env.local scripts/connect.ts`
5. Put the bot's name in `telegram` in `src/data/site.ts` and publish again, so the page shows the button.

## Where the spending is kept

In the chat itself. The bot pins one message a month and edits it. There's no database and no account, and the site stores nothing. When the message is nearly full, the oldest entries are folded together and the totals stay right.

## What it doesn't do

- See last month once a new month starts. Each month has its own pinned message, so "this week" starts again on the 1st.
- Work if you pin something newer in the same chat. It only sees the newest pinned message.
- Read photos of bills or voice notes.
- Connect to accounting software. A real version could, with a database.

It's been tested against a pretend Telegram, not yet the real one.

## Built with

Next.js 16, TypeScript, Tailwind CSS 4, and the Khand and Mukta typefaces.
