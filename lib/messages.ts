import { getDb } from "./db";

/* What visitors send through the website's forms: the free call (homepage), support requests, website moves, domain
   transfers and the newsletter. The forms post to app/api/message, which saves them in the database
   (table "messages"). The admin panel has no screen for them: they are meant to go to WHMCS as tickets. */

const KINDS = ["call", "support", "move", "transfer", "newsletter"] as const;
type Kind = (typeof KINDS)[number];
const REPLY_BY = ["chat", "wa", "call"]; // email, WhatsApp, phone call

const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
const isPhone = (s: string) => /^[+\d\s().-]+$/.test(s) && s.replace(/\D/g, "").length >= 7;
const isSite = (s: string) => /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?(\/\S*)?$/i.test(s);

/** Checks and saves one form. Returns false when something needed is missing or wrong. */
export function saveMessage(input: unknown): boolean {
  const r = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const str = (k: string, max: number) => (typeof r[k] === "string" ? (r[k] as string).trim().slice(0, max) : "");
  const kind = KINDS.find((k) => k === r.kind);
  if (!kind) return false;
  const m = { name: str("name", 100), contact: str("contact", 120), site: str("site", 200), topic: str("topic", 80), body: str("body", 2000), by: str("replyBy", 10), ref: str("ref", 12) };
  const checks: Record<Kind, () => boolean> = {
    call: () => !!m.name && isPhone(m.contact),
    support: () => !!m.name && !!m.body && (isEmail(m.contact) || isPhone(m.contact)),
    move: () => isSite(m.site),
    transfer: () => isSite(m.site),
    newsletter: () => isEmail(m.contact),
  };
  if (!checks[kind]()) return false;
  const db = getDb();
  // the same address joins the newsletter once
  if (kind === "newsletter" && db.prepare("SELECT 1 FROM messages WHERE kind = 'newsletter' AND contact = ? COLLATE NOCASE").get(m.contact)) return true;
  db.prepare("INSERT INTO messages (kind, name, contact, site, topic, body, reply_by, ref) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .run(kind, m.name, m.contact, m.site, m.topic, m.body, REPLY_BY.includes(m.by) ? m.by : "", /^#IH-\d{5}$/.test(m.ref) ? m.ref : "");
  return true;
}
