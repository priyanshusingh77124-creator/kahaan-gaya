"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

export type PreviewCopy = {
  /** Made-up business names on this demo. A preview link swaps them for the visitor's business. */
  names: string[];
  /** Shown in the bar, e.g. "Preview made for Sharma Sweets, Lucknow." */
  madeFor: string;
  /** What the rest of the demo is, in one short sentence */
  note: string;
  cta: string;
  dismiss: string;
  /** Full number with country code, digits only. Empty hides the button. */
  whatsapp: string;
  /** Start of the WhatsApp message. {name} is filled in. */
  message: string;
  newTab: string;
};

const KEY = "headscratch-preview";
const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT"]);
const ATTRIBUTES = ["alt", "aria-label", "title", "placeholder"];
/** Sentences saying the business is made up keep its made-up name, so nobody reads that theirs is */
const HONEST = /made.up|demo|fictional|not real|isn.t real/i;
const SENTENCE = "p, li, small, figcaption, footer, dd, td, h1, h2, h3, h4";

type Preview = { name: string; city: string; plain: boolean };

const never = () => () => {};
let cached: Preview | null | undefined;

/** Reads ?for= and ?city= once, then remembers them for the visit so links inside the demo keep the preview. */
function readPreview(): Preview | null {
  if (cached !== undefined) return cached;
  const params = new URLSearchParams(window.location.search);
  const plain = params.has("plain");
  const clean = (value: string | null) => (value ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 60);
  let name = clean(params.get("for"));
  let city = clean(params.get("city"));
  try {
    if (name) sessionStorage.setItem(KEY, JSON.stringify({ name, city }));
    else ({ name = "", city = "" } = JSON.parse(sessionStorage.getItem(KEY) ?? "{}") as Partial<Preview>);
  } catch {
    // Storage can be blocked. The preview then lasts for this page only.
  }
  cached = name ? { name, city, plain } : null;
  return cached;
}

/** Swaps every made-up business name in the page for the visitor's, without touching anything else. */
function swapNames(root: Node, names: string[], name: string) {
  const swap = (text: string) => names.reduce((out, old) => out.split(old).join(name), text);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let node: Node | null = walker.currentNode; node; node = walker.nextNode()) {
    if (node instanceof Element) {
      if (node.closest("[data-preview-bar]")) continue;
      for (const attr of ATTRIBUTES) {
        const value = node.getAttribute(attr);
        if (value && names.some((n) => value.includes(n))) node.setAttribute(attr, swap(value));
      }
    } else if (node.parentElement && !SKIP.has(node.parentElement.tagName) && !node.parentElement.closest("[data-preview-bar]")) {
      const value = node.nodeValue ?? "";
      if (!names.some((n) => value.includes(n))) continue;
      const sentence = node.parentElement.closest(SENTENCE) ?? node.parentElement;
      if (!HONEST.test(sentence.textContent ?? "")) node.nodeValue = swap(value);
    }
  }
  if (names.some((n) => document.title.includes(n))) document.title = swap(document.title);
}

/**
 * Personal previews for cold messages: /?for=Sharma+Sweets&city=Lucknow shows this demo
 * with that business's name, under a bar that says plainly it's a preview.
 * Without ?for= it renders nothing, so the demo itself is unchanged.
 */
export function PreviewFor({ copy }: { copy: PreviewCopy }) {
  // The static page has no preview; the browser reads it from the address after loading
  const preview = useSyncExternalStore(never, readPreview, () => null);
  const [open, setOpen] = useState(true);

  useEffect(() => {
    const found = preview;
    if (!found) return;
    document.documentElement.dataset.preview = "on";
    const names = copy.names.filter((n) => n && !found.name.includes(n));
    if (names.length === 0) return;
    // Pages and replies that appear later (other pages, chat answers) get the name too
    const observer = new MutationObserver((changes) => {
      for (const change of changes) {
        if (change.type === "characterData" && change.target.parentNode) swapNames(change.target.parentNode, names, found.name);
        change.addedNodes.forEach((node) => swapNames(node, names, found.name));
      }
    });
    // Wait until React has finished bringing the page to life, or changed text would not match what it expects
    let cancelled = false;
    const start = () => {
      if (cancelled) return;
      swapNames(document.body, names, found.name);
      observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    };
    const idle = () => ("requestIdleCallback" in window ? requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 300));
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("load", idle);
      observer.disconnect();
    };
  }, [preview, copy.names]);

  if (!preview || !open) return null;
  const who = preview.city ? `${preview.name}, ${preview.city}` : preview.name;
  const href = copy.whatsapp
    ? `https://wa.me/${copy.whatsapp}?text=${encodeURIComponent(copy.message.replace("{name}", who))}`
    : "";

  return (
    <aside data-preview-bar aria-label={copy.madeFor.replace("{name}", who)} className="bg-[#14183A] text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 py-3 pr-2 pl-5 text-[0.9375rem] leading-snug sm:pr-4 sm:pl-8">
        <p className="min-w-[16rem] flex-1">
          <strong className="font-semibold">{copy.madeFor.replace("{name}", who)}</strong> {copy.note}
        </p>
        {href && !preview.plain && (
          <a
            href={href}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-11 items-center rounded-full bg-[#FFE14D] px-5 font-semibold text-[#14183A] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE14D]"
          >
            {copy.cta}
            <span className="sr-only"> {copy.newTab}</span>
          </a>
        )}
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#FFE14D]"
        >
          <span className="sr-only">{copy.dismiss}</span>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </aside>
  );
}
