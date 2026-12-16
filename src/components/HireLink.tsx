"use client";

import { useSyncExternalStore } from "react";
import { site } from "@/data/site";

const never = () => () => {};

/** Opening the site with ?plain hides this link for the visit, for freelance sites that don't allow contact links. */
function openedPlain(): boolean {
  try {
    if (new URLSearchParams(window.location.search).has("plain")) sessionStorage.setItem("plain", "1");
    return sessionStorage.getItem("plain") === "1";
  } catch {
    return false;
  }
}

export function HireLink() {
  const plain = useSyncExternalStore(never, openedPlain, () => false);
  if (plain) return null;
  return (
    <a href={site.footer.href} target="_blank" rel="noopener" className="inline-block font-semibold underline underline-offset-4">
      {site.footer.link}
      <span className="sr-only"> {site.newTab}</span>
    </a>
  );
}
