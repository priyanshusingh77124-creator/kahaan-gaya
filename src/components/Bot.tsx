"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { site, type Category } from "@/data/site";
import { fill, reply, rupees, sampleEntries, todayInIndia, type Entry } from "@/lib/bot";

const { chat, rack, categories, bot } = site;
const kinds = Object.keys(categories) as Category[];
type Line = { id: number; from: "you" | "bot"; text: string; kind?: Category; file?: string };

const never = () => () => {};
/** Any month will do until the visitor's own date is known: the totals come out the same */
const someday = () => "2026-01-31";

export function Bot({ intro }: { intro: ReactNode }) {
  const today = useSyncExternalStore(never, () => todayInIndia(), someday);
  const [typed, setTyped] = useState<Entry[]>();
  const [lines, setLines] = useState<Line[]>([{ id: 0, from: "bot", text: bot.hello }]);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const entries = typed ?? sampleEntries(today);

  useEffect(() => {
    if (lines.length > 1) log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" });
  }, [lines]);

  function say(text: string) {
    if (!text.trim()) return;
    const answer = reply(text, entries, today);
    const added = answer.entries.length > entries.length ? answer.entries.at(-1)?.category : undefined;
    setTyped(answer.entries);
    setLines((all) => [...all, { id: all.length, from: "you", text }, { id: all.length + 1, from: "bot", text: answer.text, kind: added, file: answer.file }]);
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!input.current) return;
    say(input.current.value);
    input.current.value = "";
    input.current.focus();
  }

  function download(file: string) {
    const url = URL.createObjectURL(new Blob([file], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: chat.fileName }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-14 px-4 pt-5 pb-16 sm:px-8 sm:pt-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:pb-24">
      <div>
        {intro}
        <section aria-label={chat.label} className="mt-7 rounded-md bg-ink p-2 text-ink">
          <div ref={log} role="log" aria-label={chat.label} tabIndex={0} className="relative flex h-72 flex-col gap-2 overflow-y-auto p-2 focus-visible:outline-white">
            {lines.map((l) => (
              <div
                key={l.id}
                className={l.from === "you" ? "max-w-[85%] self-end rounded-md bg-white px-3 py-1.5" : "max-w-[85%] self-start rounded-md px-3 py-1.5"}
                style={l.from === "bot" ? { background: l.kind ? `var(--ticket-${l.kind})` : "var(--color-steel-light)" } : undefined}
              >
                <span className="sr-only">{l.from === "you" ? chat.you : chat.bot}: </span>
                <span className="leading-snug wrap-anywhere whitespace-pre-line">{l.text}</span>
                {l.file && (
                  <button type="button" onClick={() => download(l.file!)} className="text-link block py-1.5">
                    {chat.download}
                  </button>
                )}
              </div>
            ))}
          </div>
          <form onSubmit={submit} className="mt-2 flex gap-2">
            <label htmlFor="message" className="sr-only">
              {chat.inputLabel}
            </label>
            <input ref={input} id="message" type="text" maxLength={500} autoComplete="off" enterKeyHint="send" placeholder={chat.placeholder} className="min-h-12 min-w-0 flex-1 rounded-sm bg-white px-3 placeholder:text-steel-dark focus-visible:outline-(--ticket-people)" />
            <button type="submit" className="btn bg-(--ticket-people)! text-ink! hover:bg-white! focus-visible:outline-white">
              {chat.send}
            </button>
          </form>
        </section>
        <div role="group" aria-label={chat.tryLabel} className="mt-3 flex flex-wrap gap-2">
          {chat.tries.map((t) => (
            <button key={t} type="button" onClick={() => say(t)} className="chip">
              {t}
            </button>
          ))}
        </div>
        {site.telegram ? (
          <a href={`https://t.me/${site.telegram}`} target="_blank" rel="noopener" className="btn mt-5">
            {chat.live}
            <span className="sr-only"> {site.newTab}</span>
          </a>
        ) : (
          <p className="mt-4 max-w-[52ch]">{chat.notLive}</p>
        )}
      </div>

      <section aria-labelledby="rack" className="self-start lg:sticky lg:top-8">
        <h2 id="rack" className="font-sign text-4xl leading-none font-bold">
          {rack.heading}
        </h2>
        <p className="mt-2 max-w-[52ch] text-pretty">{rack.text}</p>
        {[kinds.slice(0, 3), kinds.slice(3)].map((row) => (
          <div key={row[0]} className="mt-6 min-h-60">
            <div className="rack-bar" aria-hidden="true" />
            <div className="-mt-1 grid grid-cols-3 gap-1.5 px-1 sm:gap-4 sm:px-6">
              {row.map((kind) => (
                <Pad key={kind} kind={kind} entries={entries.filter((e) => e.category === kind && e.day.slice(0, 7) === today.slice(0, 7))} />
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

function Pad({ kind, entries }: { kind: Category; entries: Entry[] }) {
  const shown = entries.slice(-3).reverse();
  const total = entries.reduce((n, e) => n + e.paise, 0);
  return (
    <div className="pad min-w-0 self-start" style={{ "--paper": `var(--ticket-${kind})` } as React.CSSProperties}>
      <div className="ticket pt-3!">
        <h3 className="font-sign text-2xl leading-none font-semibold">{categories[kind].name}</h3>
        <p className="font-sign text-3xl leading-tight font-bold">{entries.length ? rupees(total) : rupees(0)}</p>
      </div>
      {!shown.length && <p className="ticket leading-snug">{rack.none}</p>}
      {shown.map((e, i) => (
        <p key={entries.length - i} className="ticket ticket-new text-base leading-snug">
          <span className="block wrap-break-word">{e.label}</span>
          <strong>{rupees(e.paise)}</strong>
        </p>
      ))}
      {entries.length > shown.length && <p className="ticket text-base leading-snug">{fill(rack.more, { n: entries.length - shown.length })}</p>}
    </div>
  );
}
