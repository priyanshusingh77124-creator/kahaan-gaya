import { createHash } from "node:crypto";

/** Telegram repeats this with every message, so nobody else can pretend to be Telegram. Made from the token, so there's only one thing to set. */
export const secretFor = (token: string) => createHash("sha256").update(`kahaan-gaya:${token}`).digest("hex");
