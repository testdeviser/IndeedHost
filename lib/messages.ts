import { getDb } from "./db";

/* What visitors send through the website's forms: the free call (homepage), support requests, website moves, domain
   transfers and the newsletter. The forms post to app/api/message, and the admin reads them under Messages. */

export const KINDS = {
  call: "Free Call",
  support: "Support",
  move: "Website Move",
  transfer: "Domain Transfer",
  newsletter: "Newsletter",
} as const;
export type Kind = keyof typeof KINDS;
export const REPLY_BY: Record<string, string> = { chat: "Email", wa: "WhatsApp", call: "Phone Call" };

export type Message = {
  id: number;
  kind: Kind;
  name: string;
  contact: string; // email or phone number
  site: string;
  topic: string;
  body: string;
  reply_by: string; // chat | wa | call
  ref: string; // the number shown to the customer, e.g. #IH-48123
  done: number;
  created_at: string; // UTC
};

const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
const isPhone = (s: string) => /^[+\d\s().-]+$/.test(s) && s.replace(/\D/g, "").length >= 7;
const isSite = (s: string) => /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?(\/\S*)?$/i.test(s);

/** Checks and saves one form. Returns false when something needed is missing or wrong. */
export function saveMessage(input: unknown): boolean {
  const r = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const str = (k: string, max: number) => (typeof r[k] === "string" ? (r[k] as string).trim().slice(0, max) : "");
  if (typeof r.kind !== "string" || !Object.hasOwn(KINDS, r.kind)) return false;
  const kind = r.kind as Kind;
  const m = { name: str("name", 100), contact: str("contact", 120), site: str("site", 200), topic: str("topic", 80), body: str("body", 2000), by: str("replyBy", 10), ref: str("ref", 12) };
  const ok = {
    call: () => !!m.name && isPhone(m.contact),
    support: () => !!m.name && !!m.body && (isEmail(m.contact) || isPhone(m.contact)),
    move: () => isSite(m.site),
    transfer: () => isSite(m.site),
    newsletter: () => isEmail(m.contact),
  }[kind]();
  if (!ok) return false;
  const db = getDb();
  // the same address joins the newsletter once
  if (kind === "newsletter" && db.prepare("SELECT 1 FROM messages WHERE kind = 'newsletter' AND contact = ? COLLATE NOCASE").get(m.contact)) return true;
  db.prepare("INSERT INTO messages (kind, name, contact, site, topic, body, reply_by, ref) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .run(kind, m.name, m.contact, m.site, m.topic, m.body, Object.hasOwn(REPLY_BY, m.by) ? m.by : "", /^#IH-\d{5}$/.test(m.ref) ? m.ref : "");
  return true;
}

export type Show = "new" | "done" | "newsletter";
const WHERE: Record<Show, string> = { new: "kind != 'newsletter' AND done = 0", done: "kind != 'newsletter' AND done = 1", newsletter: "kind = 'newsletter'" };

export function listMessages(show: Show, limit = 500): Message[] {
  const rows = getDb().prepare(`SELECT * FROM messages WHERE ${WHERE[show]} ORDER BY id DESC LIMIT ?`).all(limit) as Message[];
  return rows.map((m) => ({ ...m }));
}
export function countMessages(show: Show): number {
  return (getDb().prepare(`SELECT count(*) AS n FROM messages WHERE ${WHERE[show]}`).get() as { n: number }).n;
}
export function setDone(id: number, done: boolean) {
  getDb().prepare("UPDATE messages SET done = ? WHERE id = ?").run(done ? 1 : 0, id);
}
export function deleteMessage(id: number) {
  getDb().prepare("DELETE FROM messages WHERE id = ?").run(id);
}

/** A spreadsheet file (CSV) of the messages or the newsletter list. */
export function messagesCsv(what: "messages" | "newsletter"): string {
  // a cell starting with = + - @ could run as a formula in Excel, so it gets a ' in front (phone numbers are safe)
  const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) && !isPhone(v) ? "'" + v : v).replace(/"/g, '""')}"`;
  const rows =
    what === "newsletter"
      ? [["Email", "Joined (UTC)"], ...listMessages("newsletter", 1e6).map((m) => [m.contact, m.created_at])]
      : [
          ["Date (UTC)", "Type", "Status", "Name", "Email or Phone", "Reply By", "Website", "Topic", "Message", "Reference"],
          ...[...listMessages("new", 1e6), ...listMessages("done", 1e6)]
            .sort((a, b) => b.id - a.id)
            .map((m) => [m.created_at, KINDS[m.kind], m.done ? "Done" : "New", m.name, m.contact, REPLY_BY[m.reply_by] ?? "", m.site, m.topic, m.body, m.ref]),
        ];
  return "\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
