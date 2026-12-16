@AGENTS.md

# Kahaan Gaya (Telegram expense bot)

## Goal
A freelance portfolio demo: text what you spent, and the bot writes it down. The name means "where did it go?". The home baker and the spending are fictional. The bot is real and works once it has a Telegram token.

## Stack
- Next.js 16 (App Router, TypeScript, Turbopack), Tailwind CSS v4 (tokens in `@theme` in `src/app/globals.css`). No other libraries.
- `src/lib/bot.ts` is the whole bot: `reply(message, entries, today)` gives the answer and the new list. The page and Telegram both use it.
- `src/lib/telegram.ts` talks to Telegram. There's no database: each month's list is a message the bot pins in the chat.
- Read `node_modules/next/dist/docs/` before using a Next API.

## Pages
- `/` the chat and the ticket rack
- `/api/telegram` where Telegram sends messages. Answers 503 until `TELEGRAM_BOT_TOKEN` is set.
- `scripts/connect.ts` points Telegram at the site

## Design direction: "the conductor's ticket rack"
A brushed metal bar with a pad of sherbet-coloured bus tickets clipped under it for each kind of spending. A new entry tears off the pad, and the bot's answer is printed on the same colour.

| Token | Hex | Use |
|---|---|---|
| `steel` / `steel-light` / `steel-dark` | `#D9DDE0` / `#EEF0F2` / `#5B656D` | Page / second section, plain answers / hints |
| `ink` | `#17233A` | Text, chat panel, buttons |
| `--ticket-*` | pink, lime, orange, blue, yellow, lilac | One for each kind of spending, nothing else (yellow is also the Send button) |

- **Type:** Khand (bus-sign letters) for headings and totals. Mukta for the rest.
- Ticket colours sit in `:root`, not `@theme`, because Tailwind drops theme colours it doesn't see used.

## Rules
- **All wording, kinds and sample spending live in `src/data/site.ts`**, including what the bot says.
- Amounts are whole paise. Days follow India's calendar.
- Save the list before saying "Got it". Never log the token or what someone typed.
- Keep `max_connections: 1` in `connect.ts`. Two messages at once could overwrite each other's list.
- Run `npm test` after any change to `src/lib`. It includes a pretend Telegram.
- Mobile-first, Lighthouse 90+ on mobile, WCAG AA, one h1. Screenshots at 375, 768 and 1440 px after UI changes.
- Push after each commit (branch `main`). Never commit `.env*` files or secrets.
